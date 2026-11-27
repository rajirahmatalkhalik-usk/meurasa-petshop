<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Hak akses staf toko (produk, pesanan, ulasan, laporan, toko). Admin selalu lolos. */
class EnsurePermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();
        if (! $user || ! $user->hasPerm($permission)) {
            throw ApiException::forbidden('Peran Anda tidak memiliki hak akses "'.$permission.'".');
        }

        return $next($request);
    }
}
