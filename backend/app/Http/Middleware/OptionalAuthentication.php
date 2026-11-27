<?php

namespace App\Http\Middleware;

use App\Services\AuthService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Untuk endpoint publik yang menyesuaikan isi bila pengguna sudah masuk (mis. /bootstrap). Token salah = dianggap tamu. */
class OptionalAuthentication
{
    public function __construct(private readonly AuthService $auth) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $this->auth->userFromRequest($request);
        if ($user && $user->status === 'aktif') {
            $request->setUserResolver(fn () => $user);
        }

        return $next($request);
    }
}
