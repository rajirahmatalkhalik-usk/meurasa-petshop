<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\PlaceOrderRequest;
use App\Models\Address;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\OrderService;
use App\Support\ApiResponse;
use App\Support\Domain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET   /orders             daftar (pembeli: miliknya · penjual: toko · admin: semua) + cari/filter/paginasi
 * GET   /orders/{id}        detail
 * POST  /orders             checkout dari keranjang
 * POST  /orders/{id}/pay    simulasi pembayaran
 * PATCH /orders/{id}/status ubah status (staf berhak "pesanan"; pembeli hanya konfirmasi diterima)
 */
class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    public function index(Request $request): JsonResponse
    {
        $q = $this->scoped($request->user())->orderBy('createdAt', 'desc')->orderBy('_id', 'desc');

        $status = (string) $request->query('status', '');
        if ($status !== '' && $status !== 'semua') {
            abort_unless(isset(Domain::ORDER_STATUS_LABEL[$status]), 422, 'Status tidak dikenal.');
            $q->where('status', $status);
        }
        if (($term = trim((string) $request->query('q', ''))) !== '') {
            $like = $this->likeTerm($term);
            $userIds = $request->user()->isBuyer() ? [] : User::query()->where('name', 'like', $like)->get()->map->getKey()->all();
            $q->where(fn ($w) => $w->where('_id', 'like', $like)->orWhereIn('userId', $userIds));
        }

        $page = max(1, (int) $request->query('page', 1));
        $per = max(1, min(100, (int) $request->query('per_page', 20)));
        $total = (clone $q)->count();
        $rows = $q->skip(($page - 1) * $per)->take($per)->get();

        // Sertakan ringkasan pembeli & tujuan agar tabel tidak perlu memuat seluruh data pengguna/alamat.
        $users = User::query()->whereIn('_id', $rows->pluck('userId')->unique()->values()->all())->get()->keyBy(fn ($u) => $u->getKey());
        $addr = Address::query()->whereIn('_id', $rows->pluck('addressId')->unique()->values()->all())->get()->keyBy(fn ($a) => $a->getKey());
        $items = $rows->map(fn (Order $o) => $o->toArray() + [
            'customer' => ['name' => $users[$o->userId]->name ?? 'Pengguna', 'phone' => $users[$o->userId]->phone ?? ''],
            'destination' => ['district' => $addr[$o->addressId]->district ?? '', 'city' => $addr[$o->addressId]->city ?? ''],
            'total' => $o->total(),
        ])->values()->all();

        return ApiResponse::paginated($items, ['page' => $page, 'per_page' => $per, 'total' => $total, 'last_page' => max(1, (int) ceil($total / $per))]);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $o = $this->scoped($request->user())->where('_id', $id)->first();
        if (! $o) {
            throw ApiException::notFound('Pesanan tidak ditemukan.');
        }

        return ApiResponse::ok($o->toArray());
    }

    public function store(PlaceOrderRequest $request): JsonResponse
    {
        $order = $this->orders->place($request->user(), $request->validated());

        return ApiResponse::created($order->toArray(), 'Pesanan dibuat');
    }

    public function pay(Request $request, string $id): JsonResponse
    {
        $order = Order::lookup($id);

        return ApiResponse::ok($this->orders->pay($order, $request->user())->toArray(), 'Pembayaran simulasi tercatat');
    }

    public function status(Request $request, string $id): JsonResponse
    {
        $d = $request->validate([
            'status' => ['required', 'in:'.implode(',', array_keys(Domain::ORDER_STATUS_LABEL))],
            'resi' => ['nullable', 'string', 'max:40'],
        ]);
        $order = Order::lookup($id);

        return ApiResponse::ok($this->orders->changeStatus($order, $request->user(), $d['status'], $d['resi'] ?? null)->toArray(), 'Status pesanan diperbarui');
    }

    /** Query pesanan yang boleh dilihat pengguna ini. */
    private function scoped(User $user)
    {
        $q = Order::query();
        if ($user->isBuyer()) {
            return $q->where('userId', $user->id);
        }
        if ($user->isSeller()) {
            $ids = Product::query()->where('shopId', $user->shopId)->get()->map->getKey()->all();

            return $q->whereIn('items.productId', $ids);
        }

        return $q;
    }
}
