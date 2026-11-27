<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/** GET /health — memeriksa koneksi Laravel ↔ MongoDB. */
class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::connection('mongodb')->getMongoClient()->selectDatabase(config('database.connections.mongodb.database'))->command(['ping' => 1]);
        } catch (\Throwable $e) {
            report($e);

            return ApiResponse::error('Tidak dapat terhubung ke MongoDB. Pastikan layanan MongoDB berjalan dan .env benar.', 503);
        }

        return ApiResponse::ok(['api' => 'ok', 'database' => 'mongodb', 'name' => config('database.connections.mongodb.database')]);
    }
}
