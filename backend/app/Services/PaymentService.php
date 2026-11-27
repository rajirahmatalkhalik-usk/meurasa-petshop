<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\Order;
use App\Models\User;
use App\Support\Clock;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Log;

/**
 * Alur pembayaran Midtrans (tampilan pembayaran dibuat sendiri oleh frontend):
 *   1. create()  — pembeli memilih kanal; server membuat tagihan (nomor VA / kode bayar Alfamart-Indomaret,
 *                  atau tautan Snap khusus BSI/SeaBank). Nominal selalu dari database.
 *   2. Midtrans memberi tahu server lewat webhook (applyNotification).
 *   3. sync()    — rekonsiliasi manual lewat Status API (tombol "periksa status").
 *   4. expire()  — pembatalan otomatis setelah batas waktu (php artisan orders:expire-unpaid).
 * Status "lunas" HANYA berasal dari Midtrans (webhook/Status API), tidak pernah dari klien.
 *
 * Setiap pembuatan tagihan memakai order_id Midtrans sendiri ("MRS-…" untuk percobaan pertama, "MRS-…-2", dst. bila
 * pembeli mengganti kanal), karena Midtrans menolak order_id ganda. Semua order_id disimpan di `paymentRefs`.
 */
class PaymentService
{
    public function __construct(
        private readonly MidtransClient $midtrans,
        private readonly OrderService $orders,
        private readonly Notifier $notifier,
    ) {}

    /**
     * Membuat (atau mengembalikan) tagihan untuk pesanan. Idempoten selama kanal sama dan belum hampir kedaluwarsa.
     *
     * @return array<string,mixed> info pembayaran yang aman ditampilkan ke pembeli
     */
    public function create(Order $order, User $actor, ?string $channelId = null): array
    {
        $this->assertOwner($order, $actor);
        if (! $this->midtrans->isMidtrans()) {
            throw new ApiException('Pembayaran online tidak aktif (PAYMENT_DRIVER=simulation).', 409);
        }
        if ($order->status !== 'menunggu_pembayaran') {
            throw new ApiException('Pesanan ini tidak sedang menunggu pembayaran.', 409);
        }
        if ($order->paymentChannel === 'cod') {
            throw new ApiException('Pesanan bayar di tempat tidak memerlukan pembayaran online.', 409);
        }

        $channelId = $channelId ?: (string) $order->paymentChannel;
        $channel = $this->midtrans->channel($channelId);
        if (! $channel) {
            throw new ApiException('Kanal pembayaran tidak tersedia.', 422);
        }

        $info = (array) ($order->paymentInfo ?? []);
        if ($info && ($info['channel'] ?? null) === $channelId && $this->stillValid((string) ($info['expiresAt'] ?? ''))) {
            return $info;
        }

        $refs = array_values((array) ($order->paymentRefs ?? []));
        $previous = $refs ? (string) end($refs) : null;

        // Tagihan lama mungkin sudah dibayar tetapi webhook belum sampai (mis. server lokal tanpa URL publik).
        // Periksa dulu ke Midtrans agar pembeli tidak membayar dua kali.
        if ($previous !== null) {
            $status = $this->midtrans->status($previous);
            if ($this->isPaid($status)) {
                $this->apply($order, $status, $previous);
                $order = Order::lookup((string) $order->id);
                if ($order->status !== 'menunggu_pembayaran') {
                    throw new ApiException($order->status === 'dibatalkan'
                        ? 'Pesanan ini sudah dibatalkan.'
                        : 'Pembayaran untuk pesanan ini sudah diterima.', 409);
                }
            }
        }

        // Buat tagihan baru dengan order_id baru (Midtrans menolak order_id ganda).
        $attempt = (int) ($order->paymentAttempt ?? 0) + 1;
        $moid = $attempt === 1 ? (string) $order->id : "{$order->id}-{$attempt}";
        $order->paymentAttempt = $attempt;
        $order->paymentRefs = [...$refs, $moid];
        $order->save();   // disimpan sebelum memanggil Midtrans agar webhook yang datang cepat tetap dikenali

        $buyer = $actor->id === $order->userId ? $actor : User::lookup($order->userId);
        try {
            $res = $channel['mode'] === 'snap'
                ? $this->midtrans->createSnapRedirect($order, $buyer, $channelId, $channel, $moid)
                : $this->midtrans->charge($order, $buyer, $channelId, $channel, $moid);
        } catch (\Throwable $e) {
            // Gagal membuat tagihan: kembalikan referensi lama supaya pengecekan status tidak menanyakan
            // transaksi yang tidak pernah ada, dan tagihan lama (bila ada) tetap bisa dipakai.
            $order->paymentRefs = $refs;
            $order->save();
            throw $e;
        }

        // Baru setelah tagihan baru jadi, tagihan lama dibatalkan (nomor VA/kode lama tidak bisa dipakai lagi).
        if ($previous !== null) {
            $this->midtrans->cancel($previous);
        }

        $public = array_filter([
            'kind' => $res['kind'], 'channel' => $channelId, 'label' => $channel['label'], 'short' => $channel['short'],
            'vaNumber' => $res['vaNumber'] ?? null, 'paymentCode' => $res['paymentCode'] ?? null, 'store' => $res['store'] ?? null,
            'qrUrl' => $res['qrUrl'] ?? null, 'qrString' => $res['qrString'] ?? null,
            'redirectUrl' => $res['redirectUrl'] ?? null, 'expiresAt' => $res['expiresAt'], 'transactionId' => $res['transactionId'] ?? null,
        ], fn ($v) => $v !== null);

        $order->paymentChannel = $channelId;
        $order->payment = $channel['label'];
        $order->paymentInfo = $public;
        $order->paymentSnapToken = $res['token'] ?? null;
        $order->save();

        return $public;
    }

    /**
     * Rekonsiliasi dengan Status API Midtrans.
     *
     * @return array{order:Order, midtrans:?array{status_code:?string,transaction_status:?string,status_message:?string}}
     */
    public function sync(Order $order, User $actor): array
    {
        $this->assertOwner($order, $actor);
        $ref = $this->currentRef($order);
        if (! $this->midtrans->isMidtrans() || $order->status !== 'menunggu_pembayaran' || $ref === null) {
            return ['order' => $order, 'midtrans' => null];
        }
        $raw = $this->midtrans->status($ref);
        if (! empty($raw['transaction_status'])) {
            $this->apply($order, $raw, $ref);
        }
        $order = Order::lookup((string) $order->id);

        return ['order' => $order, 'midtrans' => [
            'status_code' => $raw['status_code'] ?? null,
            'transaction_status' => $raw['transaction_status'] ?? null,
            'status_message' => $raw['status_message'] ?? null,
        ]];
    }

    /** Menerapkan notifikasi webhook yang tanda tangannya sudah diverifikasi pemanggil. Idempoten. */
    public function applyNotification(array $n): ?Order
    {
        $moid = (string) ($n['order_id'] ?? '');
        if ($moid === '') {
            return null;
        }
        $order = Order::query()->where('paymentRefs', $moid)->first() ?? Order::maybe($moid);
        if (! $order) {
            return null;
        }
        $this->apply($order, $n, $moid);

        return $order;
    }

    /** Membatalkan pesanan yang melewati batas waktu bayar — setelah memastikan ke Midtrans bahwa belum dibayar. */
    public function expire(Order $order): bool
    {
        if ($order->status !== 'menunggu_pembayaran') {
            return false;
        }
        $ref = $this->currentRef($order);
        if ($this->midtrans->isMidtrans() && $ref !== null) {
            $status = $this->midtrans->status($ref);
            if (! empty($status['transaction_status'])) {
                $this->apply($order, $status, $ref);
                $order = Order::lookup((string) $order->id);
            }
        }
        if ($order->status !== 'menunggu_pembayaran') {
            return false;
        }
        $this->orders->cancelSystem($order, 'Batas waktu pembayaran habis');
        if ($this->midtrans->isMidtrans() && $ref !== null) {
            $this->midtrans->cancel($ref);   // jangan biarkan nomor VA/kode bayar tetap bisa dipakai
        }

        return true;
    }

    private function apply(Order $order, array $n, string $moid): void
    {
        // Nominal harus sama dengan total pesanan di database.
        if (isset($n['gross_amount']) && (int) round((float) $n['gross_amount']) !== $order->total()) {
            Log::warning('Midtrans: nominal tidak cocok', ['order' => $order->id, 'midtrans' => $n['gross_amount'], 'db' => $order->total()]);
            throw new ApiException('Nominal pembayaran tidak sesuai dengan pesanan.', 409);
        }

        $tx = (string) ($n['transaction_status'] ?? '');
        $fraud = (string) ($n['fraud_status'] ?? 'accept');
        $type = (string) ($n['payment_type'] ?? '');
        $current = $moid === $this->currentRef($order) || $this->currentRef($order) === null;

        if ($current) {
            $order->midtransStatus = $tx;
        }
        if ($type !== '') {
            $order->paymentType = $type;
        }

        $paid = $this->isPaid($n);
        $failed = in_array($tx, ['deny', 'cancel', 'expire', 'failure'], true) || ($tx === 'capture' && $fraud === 'deny');

        if ($paid) {
            if ($order->status === 'menunggu_pembayaran') {
                $order->status = 'diproses';
                $order->paidAt = Clock::iso();
                $order->timeline = [...(array) $order->timeline, [
                    'status' => 'Pembayaran diterima',
                    'at' => Clock::iso(),
                    'note' => 'Dikonfirmasi Midtrans'.($type ? " ({$type})" : ''),
                ]];
                $order->save();
                $this->notifier->send($order->userId, 'pembayaran', "Pembayaran untuk {$order->id} diterima.", "/pesanan/{$order->id}");
            } elseif ($order->status === 'dibatalkan') {
                // Dana masuk setelah pesanan dibatalkan (mis. kedaluwarsa): jangan hidupkan lagi — perlu refund manual.
                $order->timeline = [...(array) $order->timeline, [
                    'status' => 'Dana masuk setelah pesanan dibatalkan',
                    'at' => Clock::iso(),
                    'note' => 'Perlu pengembalian dana manual lewat dashboard Midtrans',
                ]];
                $order->save();
                Log::warning('Midtrans: pembayaran masuk untuk pesanan yang sudah dibatalkan', ['order' => $order->id]);
            } else {
                $order->save();   // sudah diproses: hanya simpan status terbaru (idempoten)
            }

            return;
        }

        // Kegagalan/kedaluwarsa hanya berlaku untuk tagihan TERBARU. Tagihan lama yang kita batalkan sendiri
        // saat pembeli mengganti kanal tidak boleh ikut membatalkan pesanan.
        if ($failed && $current && $order->status === 'menunggu_pembayaran') {
            $reason = $tx === 'expire' ? 'Batas waktu pembayaran habis' : 'Pembayaran gagal / dibatalkan';
            $this->orders->cancelSystem($order, $reason);

            return;
        }

        $order->save();   // pending dll.: catat status terakhir saja
    }

    private function isPaid(array $n): bool
    {
        $tx = (string) ($n['transaction_status'] ?? '');

        return $tx === 'settlement' || ($tx === 'capture' && (string) ($n['fraud_status'] ?? 'accept') === 'accept');
    }

    private function currentRef(Order $order): ?string
    {
        $refs = array_values((array) ($order->paymentRefs ?? []));

        return $refs ? (string) end($refs) : null;
    }

    private function assertOwner(Order $order, User $actor): void
    {
        if ($order->userId !== $actor->id && ! $actor->isAdmin()) {
            throw ApiException::forbidden();
        }
    }

    /** Tagihan dianggap masih layak dipakai bila kedaluwarsanya > 5 menit lagi. */
    private function stillValid(string $expiresAtIso): bool
    {
        if ($expiresAtIso === '') {
            return false;
        }

        return Clock::now()->addMinutes(5)->lessThan(CarbonImmutable::parse($expiresAtIso));
    }
}
