<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\TicketRequest;
use App\Models\Ticket;
use App\Services\AuditLogger;
use App\Services\Notifier;
use App\Support\ApiResponse;
use App\Support\Clock;
use App\Support\Sequence;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Pesan bantuan / keluhan.
 * POST  /tickets                kirim (tamu boleh)
 * GET   /tickets                daftar (pengguna: miliknya · admin: semua) + cari/filter/paginasi
 * POST  /tickets/{id}/messages  balas (pemilik atau admin)
 * PATCH /tickets/{id}/status    ubah status (admin)
 */
class TicketController extends Controller
{
    public function __construct(private readonly AuditLogger $audit, private readonly Notifier $notifier) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $q = Ticket::query()->orderBy('updatedAt', 'desc');
        if (! $user->isAdmin()) {
            $q->where('userId', $user->id);
        }
        if ($request->filled('status')) {
            $q->where('status', (string) $request->query('status'));
        }
        if ($term = trim((string) $request->query('q', ''))) {
            $like = $this->likeTerm($term);
            $q->where(fn ($w) => $w->where('subject', 'like', $like)->orWhere('name', 'like', $like)->orWhere('_id', 'like', $like));
        }

        return $this->paginated($q, $request);
    }

    public function store(TicketRequest $request): JsonResponse
    {
        $d = $request->validated();
        $user = $request->user();
        $at = Clock::iso();
        $ticket = Ticket::create(array_filter([
            '_id' => 'BTN-'.str_pad((string) Sequence::next('tickets'), 4, '0', STR_PAD_LEFT),
            'userId' => $user?->id,
            'name' => trim($d['name']), 'contact' => trim($d['contact']), 'category' => $d['category'],
            'orderId' => $d['orderId'] ?? null, 'subject' => trim($d['subject']),
            'status' => 'baru', 'createdAt' => $at, 'updatedAt' => $at,
            'thread' => [['by' => 'pengguna', 'name' => trim($d['name']), 'text' => trim($d['message']), 'at' => $at]],
        ], fn ($v) => $v !== null));
        $this->audit->record($user, "Mengirim pesan bantuan {$ticket->id}");

        return ApiResponse::created($ticket->toArray(), 'Pesan terkirim');
    }

    public function reply(Request $request, string $id): JsonResponse
    {
        $d = $request->validate(['text' => ['required', 'string', 'min:2', 'max:1000']]);
        $user = $request->user();
        $t = Ticket::lookup($id);
        $admin = $user->isAdmin();
        if (! $admin && $t->userId !== $user->id) {
            throw ApiException::notFound();
        }
        $at = Clock::iso();
        $t->thread = [...(array) $t->thread, ['by' => $admin ? 'admin' : 'pengguna', 'name' => $admin ? 'Admin Meurasa' : $t->name, 'text' => trim($d['text']), 'at' => $at]];
        $t->status = $admin ? 'dijawab' : ($t->status === 'selesai' ? 'diproses' : $t->status);
        $t->updatedAt = $at;
        $t->save();

        if ($admin) {
            $this->notifier->send($t->userId, 'admin', "Admin membalas pesan bantuan {$t->id}.", '/bantuan');
        }
        $this->audit->record($user, "Membalas pesan bantuan {$t->id}");

        return ApiResponse::ok($t->toArray(), 'Balasan terkirim');
    }

    public function setStatus(Request $request, string $id): JsonResponse
    {
        $d = $request->validate(['status' => ['required', 'in:baru,diproses,dijawab,selesai']]);
        $t = Ticket::lookup($id);
        $t->status = $d['status'];
        $t->updatedAt = Clock::iso();
        $t->save();
        $this->audit->record($request->user(), "Mengubah status pesan bantuan {$t->id} menjadi {$d['status']}");

        return ApiResponse::ok($t->toArray(), 'Status pesan diperbarui');
    }
}
