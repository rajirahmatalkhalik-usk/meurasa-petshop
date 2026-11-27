<?php

namespace App\Http\Controllers\Api\Admin;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\AccountRequest;
use App\Models\Setting;
use App\Models\Shop;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\AuthService;
use App\Services\Notifier;
use App\Support\ApiResponse;
use App\Support\Clock;
use App\Support\Domain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Administrasi pengguna (admin):
 * GET   /admin/users                       cari (?q=), filter (?role=, ?status=), paginasi
 * PATCH /admin/users/{id}/status
 * POST  /admin/users/{id}/change-email
 * POST  /admin/users/{id}/reset-password
 * PATCH /admin/account-requests/{id}/fee-status
 */
class UserAdminController extends Controller
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly Notifier $notifier,
        private readonly AuthService $auth,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $q = User::query()->orderBy('_id');
        if ($role = $request->query('role')) {
            $q->where('role', (string) $role);
        }
        if ($status = $request->query('status')) {
            $q->where('status', (string) $status);
        }
        if ($term = trim((string) $request->query('q', ''))) {
            $like = $this->likeTerm($term);
            $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('email', 'like', $like)->orWhere('phone', 'like', $like));
        }

        return $this->paginated($q, $request);
    }

    public function setStatus(Request $request, int $id): JsonResponse
    {
        $d = $request->validate(['status' => ['required', 'in:aktif,nonaktif']]);
        $u = User::lookup($id);
        if ($d['status'] === 'nonaktif') {
            if ($u->id === $request->user()->id) {
                throw new ApiException('Anda tidak dapat menonaktifkan akun Anda sendiri.');
            }
            if (Shop::query()->where('ownerId', $u->id)->exists()) {
                throw new ApiException('Pemilik toko aktif tidak dapat dinonaktifkan. Alihkan kepemilikan terlebih dahulu.');
            }
        }
        $u->status = $d['status'];
        $u->save();
        if ($d['status'] === 'nonaktif') {
            $this->auth->revokeAllFor($u->id);
        }
        $this->audit->record($request->user(), ($d['status'] === 'aktif' ? 'Mengaktifkan' : 'Menonaktifkan')." akun #{$id}", "user:{$id}");

        return ApiResponse::ok($u->toArray(), 'Status pengguna diperbarui');
    }

    public function changeEmail(Request $request, int $id): JsonResponse
    {
        $d = $request->validate(['email' => ['required', 'email:rfc', 'max:120'], 'basis' => ['required', 'in:permintaan,keamanan']]);
        $u = User::lookup($id);
        $email = mb_strtolower(trim($d['email']));
        if (User::query()->where('email', $email)->where('_id', '!=', $u->id)->exists()) {
            throw new ApiException('Email sudah digunakan akun lain.');
        }
        if ($email === mb_strtolower($u->email)) {
            throw new ApiException('Email baru sama dengan email saat ini.');
        }
        $fee = $d['basis'] === 'permintaan' ? (int) Setting::site()->serviceFee['email'] : 0;
        $old = $u->email;
        $u->email = $email;
        $u->save();

        AccountRequest::create([
            'userId' => $u->id, 'type' => 'email', 'basis' => $d['basis'], 'fee' => $fee,
            'feeStatus' => $fee ? 'belum_dibayar' : 'dibebaskan',
            'detail' => Domain::maskEmail($old).' → '.Domain::maskEmail($email), 'at' => Clock::iso(),
        ]);
        $this->notifier->send($u, 'admin', 'Email akun Anda diubah oleh admin.');
        $this->audit->record($request->user(),
            "Mengubah email akun #{$id}: ".Domain::maskEmail($old).' → '.Domain::maskEmail($email).' ('.($d['basis'] === 'keamanan' ? 'pemulihan keamanan, tanpa biaya' : 'permintaan pengguna, biaya '.Domain::rupiah($fee)).')',
            "user:{$id}");

        return ApiResponse::ok($u->toArray(), 'Email diperbarui');
    }

    /** Menandai akun harus mengganti sandi (tautan reset disimulasikan; tidak ada email yang dikirim). */
    public function resetPassword(Request $request, int $id): JsonResponse
    {
        $d = $request->validate(['basis' => ['required', 'in:permintaan,keamanan']]);
        $u = User::lookup($id);
        $fee = $d['basis'] === 'permintaan' ? (int) Setting::site()->serviceFee['password'] : 0;
        $u->resetPending = true;
        $u->save();

        AccountRequest::create([
            'userId' => $u->id, 'type' => 'password', 'basis' => $d['basis'], 'fee' => $fee,
            'feeStatus' => $fee ? 'belum_dibayar' : 'dibebaskan', 'detail' => 'Tautan reset kata sandi dibuat (simulasi)', 'at' => Clock::iso(),
        ]);
        $this->notifier->send($u, 'admin', 'Admin memulai reset kata sandi akun Anda. Silakan ubah kata sandi dari Pengaturan Akun.');
        $this->audit->record($request->user(), "Memulai reset kata sandi akun #{$id} (".($d['basis'] === 'keamanan' ? 'pemulihan keamanan' : 'permintaan pengguna').')', "user:{$id}");

        return ApiResponse::ok($u->toArray(), 'Reset kata sandi dimulai (simulasi)');
    }

    public function setFeeStatus(Request $request, int $id): JsonResponse
    {
        $d = $request->validate(['feeStatus' => ['required', 'in:belum_dibayar,dibayar,dibebaskan,dibatalkan']]);
        $r = AccountRequest::lookup($id);
        $r->feeStatus = $d['feeStatus'];
        $r->save();
        $this->audit->record($request->user(), "Status biaya layanan #{$id} → {$d['feeStatus']}", "user:{$r->userId}");

        return ApiResponse::ok($r->toArray(), 'Status biaya diperbarui');
    }
}
