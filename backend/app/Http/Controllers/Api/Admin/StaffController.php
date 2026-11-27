<?php

namespace App\Http\Controllers\Api\Admin;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Notif;
use App\Models\Shop;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\AuthService;
use App\Support\ApiResponse;
use App\Support\Clock;
use App\Support\Domain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

/**
 * Staf toko (admin):
 * POST   /shops/{shop}/staff                tambah staf
 * PUT    /staff/{id}                        ubah peran & hak akses
 * DELETE /staff/{id}                        hapus staf
 * POST   /shops/{shop}/transfer-ownership   alihkan kepemilikan
 */
class StaffController extends Controller
{
    public function __construct(private readonly AuditLogger $audit, private readonly AuthService $auth) {}

    public function store(Request $request, int $shop): JsonResponse
    {
        $s = Shop::lookup($shop);
        $d = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:80'],
            'email' => ['required', 'email:rfc', 'max:120'],
            'phone' => ['required', 'string', 'regex:/^[\d\s+-]{9,16}$/'],
            'staffRole' => ['required', Rule::in(config('meurasa.staff_roles'))],
            'perms' => ['present', 'array'],
            'perms.*' => ['string', Rule::in(Domain::ALL_PERMS)],
        ]);
        $email = mb_strtolower(trim($d['email']));
        if (User::query()->where('email', $email)->exists()) {
            throw new ApiException('Email sudah digunakan akun lain.');
        }
        if ($d['staffRole'] === 'pemilik') {
            throw new ApiException('Pemilik hanya dapat ditetapkan melalui pengalihan kepemilikan.');
        }

        $u = User::create([
            'name' => trim($d['name']), 'email' => $email, 'phone' => $d['phone'], 'role' => 'penjual', 'staffRole' => $d['staffRole'],
            'perms' => array_values(array_unique($d['perms'])), 'shopId' => $s->id,
            // Sandi awal dari .env; akun ditandai harus mengganti sandi.
            'password' => Hash::make(config('meurasa.staff_initial_password')),
            'status' => 'aktif', 'joined' => Clock::now()->format('Y-m-d'), 'resetPending' => true,
            'notifPrefs' => Domain::NOTIF_DEFAULT_PREFS,
        ]);
        $this->audit->record($request->user(), "Menambah staf {$u->name} ({$d['staffRole']})", "user:{$u->id}");

        return ApiResponse::created($u->toArray(), 'Anggota staf ditambahkan');
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $u = $this->staff($id);
        $d = $request->validate([
            'staffRole' => ['required', Rule::in(config('meurasa.staff_roles'))],
            'perms' => ['present', 'array'],
            'perms.*' => ['string', Rule::in(Domain::ALL_PERMS)],
        ]);
        $owner = $this->isOwner($u->id);
        if ($owner && $d['staffRole'] !== 'pemilik') {
            throw new ApiException('Peran pemilik hanya berubah melalui pengalihan kepemilikan.');
        }
        if (! $owner && $d['staffRole'] === 'pemilik') {
            throw new ApiException('Gunakan alur pengalihan kepemilikan.');
        }
        $u->staffRole = $d['staffRole'];
        $u->perms = array_values(array_unique($d['perms']));
        $u->save();
        $this->audit->record($request->user(), "Mengubah peran/hak akses staf #{$id}", "user:{$id}");

        return ApiResponse::ok($u->toArray(), 'Hak akses diperbarui');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $u = $this->staff($id);
        if ($this->isOwner($u->id)) {
            throw new ApiException('Pemilik toko aktif tidak dapat dihapus. Alihkan kepemilikan terlebih dahulu.');
        }
        $this->auth->revokeAllFor($u->id);
        Notif::query()->where('userId', $u->id)->delete();
        $u->delete();
        $this->audit->record($request->user(), "Menghapus anggota staf #{$id}", "user:{$id}");

        return ApiResponse::ok(null, 'Anggota staf dihapus');
    }

    public function transferOwnership(Request $request, int $shop): JsonResponse
    {
        $d = $request->validate(['newOwnerId' => ['required', 'integer']]);
        $s = Shop::lookup($shop);
        $new = User::maybe($d['newOwnerId']);
        if (! $new || (int) $new->shopId !== $s->id || $new->status !== 'aktif' || $new->id === $s->ownerId) {
            throw new ApiException('Calon pemilik harus staf aktif di toko ini.');
        }
        $old = User::maybe($s->ownerId);
        $s->ownerId = $new->id;
        $s->save();
        $new->staffRole = 'pemilik';
        $new->perms = Domain::ALL_PERMS;
        $new->save();
        if ($old) {
            $old->staffRole = 'admin_toko';
            $old->save();
        }
        $this->audit->record($request->user(), "Mengalihkan kepemilikan toko \"{$s->name}\" dari akun #{$old?->id} ke #{$new->id}", "user:{$new->id}");

        return ApiResponse::ok($s->toArray(), 'Kepemilikan toko dialihkan');
    }

    private function staff(int $id): User
    {
        $u = User::lookup($id);
        if (! $u->isSeller()) {
            throw ApiException::notFound('Staf tidak ditemukan.');
        }

        return $u;
    }

    private function isOwner(int $userId): bool
    {
        return Shop::query()->where('ownerId', $userId)->exists();
    }
}
