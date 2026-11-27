<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\PaymentService;
use App\Support\Clock;
use Illuminate\Console\Command;

class ExpireUnpaidOrders extends Command
{
    protected $signature = 'orders:expire-unpaid';

    protected $description = 'Membatalkan pesanan yang melewati batas waktu pembayaran dan mengembalikan stok/voucher';

    public function handle(PaymentService $payments): int
    {
        $hours = max(1, (int) config('meurasa.payment.expiry_hours', 24));
        $limit = Clock::iso(Clock::now()->subHours($hours));

        $cancelled = 0;
        foreach (Order::query()->where('status', 'menunggu_pembayaran')->where('createdAt', '<', $limit)->get() as $order) {
            // Tagihan yang dibuat ulang belakangan (ganti kanal) punya batas waktunya sendiri.
            $expiresAt = (string) (((array) ($order->paymentInfo ?? []))['expiresAt'] ?? '');
            if ($expiresAt !== '' && Clock::now()->lessThan(\Carbon\CarbonImmutable::parse($expiresAt))) {
                continue;
            }
            try {
                $cancelled += $payments->expire($order) ? 1 : 0;
            } catch (\Throwable $e) {
                $this->error("{$order->id}: {$e->getMessage()}");   // lanjutkan ke pesanan berikutnya
            }
        }
        $this->info("Pesanan kedaluwarsa dibatalkan: {$cancelled}");

        return self::SUCCESS;
    }
}
