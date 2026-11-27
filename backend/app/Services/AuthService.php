<?php

namespace App\Services;

use App\Models\ApiToken;
use App\Models\User;
use App\Support\Clock;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Autentikasi berbasis token (Bearer). Token acak 64 karakter diberikan ke klien sekali saja;
 * di database hanya tersimpan hash SHA-256-nya (koleksi `api_tokens`), sehingga kebocoran database
 * tidak membocorkan token yang masih aktif.
 */
class AuthService
{
    public function issueToken(User $user): string
    {
        $this->pruneExpired();

        $plain = Str::random(64);
        ApiToken::create([
            'token' => hash('sha256', $plain),
            'userId' => $user->id,
            'createdAt' => Clock::iso(),
            'expiresAt' => Clock::iso(Clock::now()->addDays((int) config('meurasa.token_ttl_days', 14))),
            'lastUsedAt' => Clock::iso(),
        ]);

        return $plain;
    }

    /** Pengguna pemilik token pada request ini, atau null bila token hilang/tidak valid/kedaluwarsa. */
    public function userFromRequest(Request $request): ?User
    {
        $plain = $request->bearerToken();
        if (! $plain) {
            return null;
        }
        $token = ApiToken::query()
            ->where('token', hash('sha256', $plain))
            ->where('expiresAt', '>', Clock::iso())
            ->first();
        if (! $token) {
            return null;
        }

        return User::maybe($token->userId);
    }

    public function revoke(Request $request): void
    {
        if ($plain = $request->bearerToken()) {
            ApiToken::query()->where('token', hash('sha256', $plain))->delete();
        }
    }

    /** Dipanggil saat sandi diganti atau akun dinonaktifkan: semua sesi lama dicabut. */
    public function revokeAllFor(int $userId, ?Request $except = null): void
    {
        $q = ApiToken::query()->where('userId', $userId);
        if ($except && ($plain = $except->bearerToken())) {
            $q->where('token', '!=', hash('sha256', $plain));
        }
        $q->delete();
    }

    private function pruneExpired(): void
    {
        ApiToken::query()->where('expiresAt', '<=', Clock::iso())->delete();
    }
}
