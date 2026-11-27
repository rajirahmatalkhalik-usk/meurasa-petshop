<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Notif;
use App\Services\AuditLogger;
use App\Services\AuthService;
use App\Support\ApiResponse;
use App\Support\Domain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/**
 * Akun sendiri (semua peran yang sudah masuk):
 * PATCH /me · PATCH /me/password · PUT /me/notification-preferences · GET /me/notifications · POST /me/notifications/read
 */
class AccountController extends Controller
{
    public function __construct(private readonly AuditLogger $audit, private readonly AuthService $auth) {}

    public function update(Request $request): JsonResponse
    {
        $d = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:80'],
            'email' => ['required', 'email:rfc', 'max:120'],
            'phone' => ['required', 'string', 'regex:/^[\d\s+-]{9,16}$/'],
            'avatar' => ['nullable', 'string', 'max:700000'],
        ], ['phone.regex' => 'Nomor telepon 9–16 digit.']);
        $user = $request->user();
        $email = mb_strtolower(trim($d['email']));
        if (\App\Models\User::query()->where('email', $email)->where('_id', '!=', $user->id)->exists()) {
            throw new ApiException('Email sudah dipakai akun lain.');
        }
        $user->name = trim($d['name']);
        $user->email = $email;
        $user->phone = $d['phone'];
        if (! empty($d['avatar'])) {
            $user->avatar = $d['avatar'];
        } else {
            $user->offsetUnset('avatar');
        }
        $user->save();
        $this->audit->record($user, 'Memperbarui profil', "user:{$user->id}");

        return ApiResponse::ok($user->toArray(), 'Profil disimpan');
    }

    public function changePassword(Request $request): JsonResponse
    {
        $d = $request->validate([
            'old' => ['required', 'string', 'max:100'],
            'next' => ['required', 'string', 'min:6', 'max:100'],
        ], ['next.min' => 'Kata sandi baru minimal 6 karakter.']);
        $user = $request->user();
        if (! Hash::check($d['old'], $user->password)) {
            throw new ApiException('Kata sandi saat ini salah.');
        }
        if ($d['old'] === $d['next']) {
            throw new ApiException('Kata sandi baru harus berbeda dari yang lama.');
        }
        $user->password = Hash::make($d['next']);
        $user->resetPending = false;
        $user->save();
        $this->auth->revokeAllFor($user->id, $request); // sesi di perangkat lain dicabut
        $this->audit->record($user, 'Mengganti kata sandi', "user:{$user->id}");

        return ApiResponse::ok(null, 'Kata sandi diperbarui');
    }

    public function notificationPreferences(Request $request): JsonResponse
    {
        $rules = [];
        foreach (Domain::NOTIF_KEYS as $k) {
            $rules[$k] = ['required', 'boolean'];
        }
        $d = $request->validate($rules);
        $user = $request->user();
        $user->notifPrefs = array_map('boolval', $d);
        $user->save();

        return ApiResponse::ok($user->toArray(), 'Preferensi disimpan');
    }

    public function notifications(Request $request): JsonResponse
    {
        return $this->paginated(Notif::query()->where('userId', $request->user()->id)->orderBy('at', 'desc'), $request, null, 30);
    }

    public function markNotificationsRead(Request $request): JsonResponse
    {
        Notif::query()->where('userId', $request->user()->id)->where('read', false)->update(['read' => true]);

        return ApiResponse::ok(null);
    }
}
