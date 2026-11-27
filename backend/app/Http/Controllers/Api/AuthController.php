<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\AuthService;
use App\Support\ApiResponse;
use App\Support\Clock;
use App\Support\Domain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/** POST /auth/register, POST /auth/login, POST /auth/logout, GET /auth/me */
class AuthController extends Controller
{
    public function __construct(private readonly AuthService $auth, private readonly AuditLogger $audit) {}

    public function register(RegisterRequest $request): JsonResponse
    {
        $email = mb_strtolower(trim($request->validated('email')));
        if (User::query()->where('email', $email)->exists()) {
            throw new ApiException('Email sudah terdaftar.', 422);
        }

        $user = User::create([
            'name' => trim($request->validated('name')),
            'email' => $email,
            'phone' => $request->validated('phone') ?? '',
            'password' => Hash::make($request->validated('password')),
            'role' => 'pembeli',
            'status' => 'aktif',
            'joined' => Clock::today(),
            'notifPrefs' => Domain::NOTIF_DEFAULT_PREFS,
        ]);
        $this->audit->record($user, 'Mendaftar akun baru', "user:{$user->id}");

        return ApiResponse::created(['token' => $this->auth->issueToken($user), 'user' => $user->toArray()], 'Pendaftaran berhasil.');
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::query()->where('email', mb_strtolower(trim($request->validated('email'))))->first();

        // Pesan sama untuk email salah/sandi salah agar tidak membocorkan keberadaan akun.
        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw new ApiException('Email atau kata sandi tidak cocok.', 401);
        }
        if ($user->status === 'nonaktif') {
            throw new ApiException('Akun ini dinonaktifkan. Hubungi admin.', 403);
        }
        $this->audit->record($user, 'Masuk ke sistem', "user:{$user->id}");

        return ApiResponse::ok(['token' => $this->auth->issueToken($user), 'user' => $user->toArray()]);
    }

    public function logout(Request $request): JsonResponse
    {
        $this->auth->revoke($request);

        return ApiResponse::ok(null, 'Anda telah keluar.');
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::ok($request->user()->toArray());
    }
}
