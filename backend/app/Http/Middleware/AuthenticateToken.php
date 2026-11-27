<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use App\Services\AuthService;
use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Mewajibkan token Bearer yang valid. Pengguna tersedia lewat $request->user(). */
class AuthenticateToken
{
    public function __construct(private readonly AuthService $auth) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $this->auth->userFromRequest($request);
        if (! $user) {
            throw new AuthenticationException;
        }
        if ($user->status !== 'aktif') {
            throw ApiException::forbidden('Akun ini dinonaktifkan. Hubungi admin.');
        }
        $request->setUserResolver(fn () => $user);

        return $next($request);
    }
}
