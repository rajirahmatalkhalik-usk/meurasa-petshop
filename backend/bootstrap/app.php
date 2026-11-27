<?php

use App\Exceptions\ApiException;
use App\Http\Middleware\AuthenticateToken;
use App\Http\Middleware\EnsurePermission;
use App\Http\Middleware\EnsureRole;
use App\Http\Middleware\OptionalAuthentication;
use App\Support\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'auth.token' => AuthenticateToken::class,
            'auth.optional' => OptionalAuthentication::class,
            'role' => EnsureRole::class,
            'perm' => EnsurePermission::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Semua error di bawah /api dikembalikan sebagai JSON dengan format yang konsisten.
        $exceptions->shouldRenderJsonWhen(fn (Request $request, Throwable $e) => $request->is('api/*') || $request->expectsJson());

        $exceptions->render(function (Throwable $e, Request $request) {
            if (! ($request->is('api/*') || $request->expectsJson())) {
                return null;
            }

            if ($e instanceof ApiException) {
                return ApiResponse::error($e->getMessage(), $e->status());
            }
            if ($e instanceof ValidationException) {
                return ApiResponse::error(collect($e->errors())->flatten()->first() ?? 'Data tidak valid.', 422, $e->errors());
            }
            if ($e instanceof AuthenticationException) {
                return ApiResponse::error('Sesi tidak valid atau sudah berakhir. Silakan masuk kembali.', 401);
            }
            if ($e instanceof AuthorizationException) {
                return ApiResponse::error('Anda tidak memiliki akses untuk tindakan ini.', 403);
            }
            if ($e instanceof ModelNotFoundException || $e instanceof NotFoundHttpException) {
                return ApiResponse::error('Data tidak ditemukan.', 404);
            }
            // Gagal terhubung ke MongoDB (server mati, kredensial salah, dsb).
            $dbDown = [
                \MongoDB\Driver\Exception\ConnectionTimeoutException::class,
                \MongoDB\Driver\Exception\ConnectionException::class,
                \MongoDB\Driver\Exception\AuthenticationException::class,
            ];
            foreach ($dbDown as $class) {
                if ($e instanceof $class) {
                    report($e);

                    return ApiResponse::error('Database MongoDB tidak dapat dihubungi. Pastikan MongoDB berjalan dan konfigurasi .env benar.', 503);
                }
            }
            if ($e instanceof HttpExceptionInterface) {
                return ApiResponse::error($e->getMessage() ?: 'Permintaan tidak dapat diproses.', $e->getStatusCode());
            }

            return null; // 500: ditangani handler bawaan (detail hanya tampil bila APP_DEBUG=true).
        });
    })
    ->create();
