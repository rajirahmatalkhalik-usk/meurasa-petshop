<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\StatsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** GET /stats/sales?days=30 — ringkasan & deret harian penjualan untuk dashboard (penjual: hanya tokonya). */
class StatsController extends Controller
{
    public function sales(Request $request, StatsService $stats): JsonResponse
    {
        return ApiResponse::ok($stats->sales($request->user(), (int) $request->query('days', 30)));
    }
}
