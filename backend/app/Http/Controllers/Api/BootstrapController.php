<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\SnapshotService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET /bootstrap — seluruh data yang boleh dilihat pengguna saat ini (lihat SnapshotService).
 * Dipanggil frontend saat aplikasi dimuat dan setelah setiap perubahan data.
 */
class BootstrapController extends Controller
{
    public function __invoke(Request $request, SnapshotService $snapshots): JsonResponse
    {
        return ApiResponse::ok($snapshots->build($request->user()));
    }
}
