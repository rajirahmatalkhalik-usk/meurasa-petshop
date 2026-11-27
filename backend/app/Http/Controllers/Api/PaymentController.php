<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\MidtransClient;
use App\Services\PaymentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * POST /orders/{id}/payment             buat/ambil tagihan (VA / kode gerai / tautan Snap BSI-SeaBank)
 * POST /orders/{id}/payment-sync        rekonsiliasi status ke Midtrans (setelah popup ditutup)
 * POST /payments/midtrans/notification  webhook Midtrans (publik; dilindungi tanda tangan SHA-512)
 */
class PaymentController extends Controller
{
    public function __construct(private readonly PaymentService $payments, private readonly MidtransClient $midtrans) {}

    /** Membuat / mengambil tagihan untuk pesanan. Body opsional: { channel } untuk mengganti kanal. */
    public function create(Request $request, string $id): JsonResponse
    {
        $d = $request->validate(['channel' => ['nullable', 'string', 'max:20']]);
        $info = $this->payments->create(Order::lookup($id), $request->user(), $d['channel'] ?? null);

        return ApiResponse::ok($info, 'Tagihan pembayaran siap');
    }

    public function sync(Request $request, string $id): JsonResponse
    {
        $r = $this->payments->sync(Order::lookup($id), $request->user());

        return ApiResponse::ok([
            'status' => $r['order']->status,
            'midtransStatus' => $r['order']->midtransStatus,
            'midtrans' => $r['midtrans'],   // jawaban mentah Midtrans (diagnosis): status_code, transaction_status, status_message
        ]);
    }

    public function notification(Request $request): JsonResponse
    {
        $n = $request->json()->all();

        if (! $this->midtrans->signatureIsValid($n)) {
            Log::warning('Midtrans webhook: tanda tangan tidak valid', ['order' => $n['order_id'] ?? null, 'ip' => $request->ip()]);

            return ApiResponse::error('Tanda tangan tidak valid.', 403);
        }

        try {
            $order = $this->payments->applyNotification($n);
        } catch (ApiException $e) {
            // Mis. nominal tidak cocok: sudah dicatat di log. Balas 200 agar Midtrans tidak mengirim ulang tanpa henti.
            Log::warning('Midtrans webhook ditolak', ['order' => $n['order_id'] ?? null, 'reason' => $e->getMessage()]);

            return ApiResponse::ok(null, 'Notifikasi diabaikan: '.$e->getMessage());
        }

        // Order tak dikenal (mis. uji dari dashboard Midtrans): 200 agar Midtrans tidak mengulang terus.
        return ApiResponse::ok(null, $order ? 'Notifikasi diproses' : 'Pesanan tidak dikenal, diabaikan');
    }
}
