<?php

namespace App\Http\Controllers\Api;

use App\Support\Images;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\ReviewRequest;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\Shop;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Notifier;
use App\Support\ApiResponse;
use App\Support\Clock;
use App\Support\Domain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET   /reviews                   ulasan terbit (publik, filter ?product_id=) — admin/penjual dapat memfilter status
 * POST  /reviews                   pembeli menulis ulasan (masuk antrean moderasi)
 * PATCH /reviews/{id}/moderation   admin: tampil | ditinjau | disembunyikan (+catatan)
 * POST  /reviews/{id}/replies      penjual (hak "ulasan", produk tokonya) atau admin
 */
class ReviewController extends Controller
{
    public function __construct(private readonly AuditLogger $audit, private readonly Notifier $notifier) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $q = Review::query()->orderBy('date', 'desc')->orderBy('_id', 'desc');
        $staff = $user && ($user->isAdmin() || $user->isSeller());
        $status = $staff ? (string) $request->query('status', 'tampil') : 'tampil';
        if ($status !== 'semua') {
            $q->where('status', $status);
        }
        if ($user?->isSeller()) {
            $q->whereIn('productId', Product::query()->where('shopId', $user->shopId)->get()->map->getKey()->all());
        }
        if ($request->filled('product_id')) {
            $q->where('productId', (int) $request->query('product_id'));
        }
        if ($request->filled('rating')) {
            $q->where('rating', (int) $request->query('rating'));
        }

        return $this->paginated($q, $request, function (Review $r) {
            return $r->toArray() + ['userName' => User::maybe($r->userId)?->name ?? 'Pengguna'];
        }, 10);
    }

    public function store(ReviewRequest $request): JsonResponse
    {
        $user = $request->user();
        $d = $request->validated();
        $order = Order::query()->where('_id', $d['orderId'])->where('userId', $user->id)->first();
        if (! $order) {
            throw ApiException::notFound('Pesanan tidak ditemukan.');
        }
        if ($order->status !== 'selesai') {
            throw new ApiException('Ulasan hanya dapat ditulis untuk pesanan berstatus Selesai.');
        }
        if (! in_array($d['productId'], array_column((array) $order->items, 'productId'), true)) {
            throw new ApiException('Produk tidak ada pada pesanan ini.');
        }
        if (Review::query()->where('userId', $user->id)->where('orderId', $order->id)->where('productId', $d['productId'])->exists()) {
            throw new ApiException('Produk ini sudah diulas untuk pesanan tersebut.', 409);
        }

        $review = Review::create(array_filter([
            'productId' => $d['productId'], 'userId' => $user->id, 'orderId' => $order->id, 'rating' => $d['rating'],
            'text' => trim($d['text']), 'aspects' => $d['aspects'] ?? null, 'images' => Images::many($d['images'] ?? []),
            'date' => Clock::now()->format('Y-m-d'), 'status' => 'menunggu',
        ], fn ($v) => $v !== null));
        $this->audit->record($user, "Mengirim ulasan produk #{$d['productId']} ({$order->id})");

        return ApiResponse::created($review->toArray(), 'Ulasan terkirim dan menunggu moderasi admin.');
    }

    public function moderate(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $allowed = $user->isAdmin() ? 'menunggu,tampil,ditinjau,disembunyikan' : 'ditinjau'; // penjual hanya boleh menandai "ditinjau"
        $d = $request->validate(['status' => ['required', 'in:'.$allowed], 'note' => ['nullable', 'string', 'max:300']]);
        if ($d['status'] === 'disembunyikan' && strlen(trim((string) ($d['note'] ?? ''))) < 5) {
            throw new ApiException('Alasan penolakan wajib diisi (minimal 5 karakter).');
        }
        $review = Review::lookup($id);
        $this->assertCanAct($user, $review);

        $review->status = $d['status'];
        if (! empty($d['note'])) {
            $review->modNote = $d['note'];
        }
        $review->save();

        if (in_array($d['status'], ['tampil', 'disembunyikan'], true)) {
            $this->notifier->send($review->userId, 'ulasan',
                'Ulasan Anda '.($d['status'] === 'tampil' ? 'telah dipublikasikan' : 'tidak dipublikasikan').(! empty($d['note']) ? ": {$d['note']}" : '').'.',
                '/akun?tab=ulasan');
        }
        $this->audit->record($user, "Moderasi ulasan #{$id}: ".Domain::REVIEW_STATUS_LABEL[$d['status']].(! empty($d['note']) ? " — {$d['note']}" : ''));

        return ApiResponse::ok($review->toArray(), 'Status ulasan: '.Domain::REVIEW_STATUS_LABEL[$d['status']]);
    }

    public function reply(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $d = $request->validate(['text' => ['required', 'string', 'min:5', 'max:500']]);
        $text = trim($d['text']);
        // Sama dengan hasPersonalInfo di frontend: tidak boleh memuat email/nomor telepon pada balasan publik.
        if (preg_match('/\S+@\S+\.\S+/', $text) || preg_match('/(\d[\s-]?){9,}/', $text)) {
            throw new ApiException('Jangan cantumkan nomor telepon atau email di balasan publik. Arahkan pembeli ke Tautan Bantuan.');
        }
        $review = Review::lookup($id);
        $this->assertCanAct($user, $review);

        $by = $user->isAdmin() ? 'admin' : 'penjual';
        $name = $by === 'penjual' ? (Shop::query()->orderBy('_id')->value('name') ?? 'Penjual')." ({$user->name})" : 'Admin Meurasa';
        $review->replies = [...(array) ($review->replies ?? []), ['by' => $by, 'name' => $name, 'text' => $text, 'at' => Clock::iso()]];
        $review->save();

        $this->notifier->send($review->userId, 'ulasan', ($by === 'penjual' ? 'Penjual' : 'Admin').' membalas ulasan Anda.', '/akun?tab=ulasan');
        $this->audit->record($user, "Membalas ulasan #{$id} sebagai {$by}");

        return ApiResponse::ok($review->toArray(), 'Balasan terkirim');
    }

    private function assertCanAct(User $user, Review $review): void
    {
        if ($user->isAdmin()) {
            return;
        }
        $p = Product::maybe($review->productId);
        if (! $user->hasPerm('ulasan') || ! $p || (int) $p->shopId !== (int) $user->shopId) {
            throw ApiException::forbidden();
        }
    }
}
