<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\Order;
use App\Models\User;
use App\Support\Clock;
use Carbon\CarbonImmutable;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Klien tipis untuk Midtrans. Semua nominal berasal dari pesanan di database, tidak pernah dari klien.
 * Server Key hanya dipakai di sini (HTTP Basic Auth) dan untuk verifikasi tanda tangan webhook.
 *
 *  - Core API  : POST /v2/charge  (VA BCA/BNI/BRI/CIMB/Permata, QRIS, Alfamart, Indomaret)
 *  - Snap      : POST /snap/v1/transactions (khusus kanal yang hanya tersedia lewat Snap: BSI, SeaBank)
 *  - Status/Cancel API untuk rekonsiliasi dan pembatalan.
 */
class MidtransClient
{
    public function driver(): string
    {
        return config('meurasa.payment.driver') === 'simulation' ? 'simulation' : 'midtrans';
    }

    public function isMidtrans(): bool
    {
        return $this->driver() === 'midtrans';
    }

    public function configured(): bool
    {
        return $this->serverKey() !== '' && $this->keyMatchesEnvironment();
    }

    /** Kanal yang ditawarkan ke pembeli (tanpa Server Key). Kanal Snap disembunyikan bila dimatikan lewat .env. */
    public function channels(): array
    {
        $out = [];
        foreach ((array) config('meurasa.payment.channels') as $id => $c) {
            if ($c['mode'] === 'snap' && ! config('meurasa.payment.snap_channels')) {
                continue;
            }
            $out[] = ['id' => $id, 'label' => $c['label'], 'short' => $c['short'], 'group' => $c['group']];
        }

        return $out;
    }

    public function channel(string $id): ?array
    {
        $c = config("meurasa.payment.channels.{$id}");
        if (! $c || ($c['mode'] === 'snap' && ! config('meurasa.payment.snap_channels'))) {
            return null;
        }

        return $c;
    }

    /** Konfigurasi yang aman dibagikan ke browser. */
    public function publicConfig(): array
    {
        return [
            'driver' => $this->driver(),
            'configured' => $this->isMidtrans() ? $this->configured() : true,
            'expiryHours' => $this->expiryHours(),
            'channels' => $this->channels(),
            'codLabel' => (string) config('meurasa.payment.cod_label'),
        ];
    }

    /**
     * Core API: membuat tagihan untuk satu kanal. Mengembalikan info bayar yang sudah dinormalkan.
     *
     * @return array{kind:string,channel:string,label:string,vaNumber?:string,paymentCode?:string,store?:string,expiresAt:string,transactionId:?string,raw:array}
     */
    public function charge(Order $order, User $buyer, string $channelId, array $channel, string $midtransOrderId): array
    {
        $this->assertAmount($order);
        $payload = [
            'payment_type' => $channel['type'],
            'transaction_details' => ['order_id' => $midtransOrderId, 'gross_amount' => $order->total()],
            'customer_details' => $this->customer($buyer),
            'custom_expiry' => ['expiry_duration' => $this->expiryHours(), 'unit' => 'hour'],
        ];
        if ($channel['type'] === 'bank_transfer') {
            $payload['bank_transfer'] = ['bank' => $channel['bank']];
        }
        if ($channel['type'] === 'cstore') {
            $payload['cstore'] = ['store' => $channel['store'], 'message' => 'Meurasa Pet Shop'];   // maks. 20 karakter
        }

        if ($channel['type'] === 'qris') {
            $payload['qris'] = ['acquirer' => $channel['acquirer'] ?? 'gopay'];
        }

        $res = $this->request('POST', $this->apiBase().'/v2/charge', $payload);
        $this->assertChargeAccepted($res, $channel['label']);

        $info = [
            'channel' => $channelId,
            'label' => $channel['label'],
            'transactionId' => $res['transaction_id'] ?? null,
            'expiresAt' => $this->expiryIso($res['expiry_time'] ?? null, $order),
            'raw' => $res,
        ];

        if ($channel['type'] === 'cstore') {
            $code = (string) ($res['payment_code'] ?? '');
            if ($code === '') {
                throw new ApiException('Midtrans tidak mengembalikan kode pembayaran.', 502);
            }

            return $info + ['kind' => 'store', 'store' => (string) ($res['store'] ?? $channel['store']), 'paymentCode' => $code];
        }

        if ($channel['type'] === 'qris') {
            $qrUrl = '';
            foreach ((array) ($res['actions'] ?? []) as $a) {
                if (($a['name'] ?? '') === 'generate-qr-code' && ! empty($a['url'])) {
                    $qrUrl = (string) $a['url'];
                    break;
                }
            }
            $qrString = (string) ($res['qr_string'] ?? '');
            if ($qrUrl === '' && $qrString === '') {
                throw new ApiException('Midtrans tidak mengembalikan kode QRIS.', 502);
            }

            return $info + ['kind' => 'qr', 'qrUrl' => $qrUrl ?: null, 'qrString' => $qrString ?: null];
        }

        // Permata: permata_va_number; bank lain: va_numbers[0].va_number
        $va = $channel['type'] === 'permata'
            ? (string) ($res['permata_va_number'] ?? '')
            : (string) ($res['va_numbers'][0]['va_number'] ?? '');
        if ($va === '') {
            throw new ApiException('Midtrans tidak mengembalikan nomor virtual account.', 502);
        }

        return $info + ['kind' => 'va', 'vaNumber' => $va];
    }

    /**
     * Snap, dibatasi pada SATU kanal (hanya untuk BSI & SeaBank).
     *
     * @return array{kind:string,channel:string,label:string,redirectUrl:string,token:string,expiresAt:string,transactionId:null,raw:array}
     */
    public function createSnapRedirect(Order $order, User $buyer, string $channelId, array $channel, string $midtransOrderId): array
    {
        $this->assertAmount($order);
        $payload = [
            'transaction_details' => ['order_id' => $midtransOrderId, 'gross_amount' => $order->total()],
            'customer_details' => $this->customer($buyer),
            'enabled_payments' => [$channel['snap']],
            'expiry' => ['unit' => 'hours', 'duration' => $this->expiryHours()],
        ];
        if ($finish = $this->finishUrl($order)) {
            $payload['callbacks'] = ['finish' => $finish];   // pembeli dibawa kembali ke aplikasi setelah membayar
        }
        $res = $this->request('POST', $this->snapBase().'/snap/v1/transactions', $payload);
        if (empty($res['redirect_url']) || empty($res['token'])) {
            throw new ApiException('Midtrans tidak mengembalikan halaman pembayaran.', 502);
        }

        return [
            'kind' => 'redirect', 'channel' => $channelId, 'label' => $channel['label'],
            'redirectUrl' => (string) $res['redirect_url'], 'token' => (string) $res['token'],
            'expiresAt' => Clock::iso(Clock::now()->addHours($this->expiryHours())), 'transactionId' => null, 'raw' => [],
        ];
    }

    /**
     * Status transaksi (rekonsiliasi). Mengembalikan body mentah; `transaction_status` kosong berarti
     * transaksi belum ada / tidak ditemukan (lihat `status_message`).
     */
    public function status(string $midtransOrderId): array
    {
        $res = $this->request('GET', $this->apiBase().'/v2/'.rawurlencode($midtransOrderId).'/status', null, [404]);
        Log::info('Midtrans status', ['order' => $midtransOrderId, 'status_code' => $res['status_code'] ?? null, 'transaction_status' => $res['transaction_status'] ?? null, 'message' => $res['status_message'] ?? null]);

        return $res;
    }

    /** Membatalkan transaksi pending di Midtrans (best effort; kegagalan hanya dicatat). */
    public function cancel(string $midtransOrderId): void
    {
        try {
            $this->request('POST', $this->apiBase().'/v2/'.rawurlencode($midtransOrderId).'/cancel', [], [404, 412]);
        } catch (\Throwable $e) {
            Log::warning('Midtrans cancel gagal', ['order' => $midtransOrderId, 'error' => $e->getMessage()]);
        }
    }

    /** Tanda tangan notifikasi: SHA512(order_id + status_code + gross_amount + ServerKey). */
    public function signatureIsValid(array $n): bool
    {
        $given = (string) ($n['signature_key'] ?? '');
        if ($given === '' || $this->serverKey() === '') {
            return false;
        }
        $expected = hash('sha512', ($n['order_id'] ?? '').($n['status_code'] ?? '').($n['gross_amount'] ?? '').$this->serverKey());

        return hash_equals($expected, $given);
    }

    public function expiryHours(): int
    {
        return max(1, (int) config('meurasa.payment.expiry_hours', 24));
    }

    /**
     * Core API membalas HTTP 200 meski gagal; hasilnya ada di `status_code` pada body
     * (201 = tagihan dibuat/pending, 200 = sukses, 4xx = ditolak, mis. kanal belum aktif di akun).
     */
    private function assertChargeAccepted(array $res, string $label): void
    {
        $code = (string) ($res['status_code'] ?? '');
        if (in_array($code, ['200', '201'], true)) {
            return;
        }
        Log::error('Midtrans charge ditolak', ['status_code' => $code, 'body' => $res]);
        $msg = $res['validation_messages'][0] ?? $res['status_message'] ?? 'alasan tidak diketahui';
        throw new ApiException("Midtrans menolak pembayaran {$label} ({$code}): {$msg}. Pastikan kanal ini aktif di akun Midtrans Anda.", 502);
    }

    /** `expiry_time` Midtrans berformat "YYYY-MM-DD HH:MM:SS" dalam WIB. */
    private function expiryIso(?string $expiryTime, Order $order): string
    {
        if ($expiryTime) {
            try {
                return Clock::iso(CarbonImmutable::parse($expiryTime, 'Asia/Jakarta')->utc());
            } catch (\Throwable) {
                // jatuh ke perhitungan di bawah
            }
        }

        return Clock::iso(Clock::now()->addHours($this->expiryHours()));
    }

    private function customer(User $buyer): array
    {
        return array_filter([
            'first_name' => mb_substr($buyer->name, 0, 50),
            'email' => $buyer->email,
            'phone' => preg_replace('/[^0-9+]/', '', (string) $buyer->phone) ?: null,
        ]);
    }

    private function request(string $method, string $url, ?array $json, array $tolerate = []): array
    {
        if ($this->serverKey() === '') {
            throw new ApiException('Pembayaran belum dikonfigurasi: MIDTRANS_SERVER_KEY belum diisi di backend/.env.', 503);
        }
        if (! $this->keyMatchesEnvironment()) {
            throw new ApiException('MIDTRANS_SERVER_KEY tidak cocok dengan MIDTRANS_IS_PRODUCTION: key sandbox berawalan "SB-Mid-server-", key production "Mid-server-".', 503);
        }

        try {
            $http = Http::withBasicAuth($this->serverKey(), '')->acceptJson()->timeout(20);
            $res = $method === 'GET' ? $http->get($url) : $http->asJson()->post($url, $json ?? []);
        } catch (ConnectionException $e) {
            Log::error('Midtrans tidak terjangkau', ['url' => $url, 'error' => $e->getMessage()]);
            throw new ApiException('Layanan pembayaran (Midtrans) tidak dapat dihubungi. Coba lagi sebentar.', 503);
        }

        if ($res->failed() && ! in_array($res->status(), $tolerate, true)) {
            Log::error('Midtrans menolak permintaan', ['url' => $url, 'status' => $res->status(), 'body' => $res->json() ?? $res->body()]);
            $msg = is_array($res->json('error_messages'))
                ? implode(' ', $res->json('error_messages'))
                : (string) ($res->json('status_message') ?? $res->json('error') ?? $res->json('message') ?? '');
            $auth = in_array($res->status(), [401, 403], true);
            $hint = match (true) {
                $auth && str_contains($url, '/snap/') => ' — Server Key belum punya akses Snap (BSI/SeaBank). Aktifkan Snap di dashboard Midtrans, '
                    .'atau sembunyikan kanal ini dengan MIDTRANS_SNAP_CHANNELS=false di backend/.env.',
                $auth => ' — Server Key salah, tidak cocok dengan mode '.($this->production() ? 'production' : 'sandbox')
                    .' (MIDTRANS_IS_PRODUCTION), atau izinnya belum cukup.',
                default => '',
            };
            throw new ApiException('Midtrans menolak permintaan'.($msg !== '' ? ": {$msg}" : '').($hint ?: '.'), $auth ? 503 : 502);
        }

        return (array) ($res->json() ?? []);
    }

    /** Key sandbox berawalan "SB-Mid-server-"; key production "Mid-server-". */
    public function keyMatchesEnvironment(): bool
    {
        $sandboxKey = str_starts_with($this->serverKey(), 'SB-');

        return $this->serverKey() === '' || $sandboxKey !== $this->production();
    }

    private function assertAmount(Order $order): void
    {
        if ($order->total() < 1) {
            throw new ApiException('Total pesanan harus lebih dari Rp0 untuk dibayar online.', 422);
        }
    }

    /** URL halaman pembayaran di frontend (routing berbasis hash). Kosong bila FRONTEND_URL tidak diisi. */
    private function finishUrl(Order $order): ?string
    {
        $base = rtrim(trim((string) config('meurasa.frontend_url')), '/');

        return $base === '' ? null : $base.'/#/bayar/'.rawurlencode((string) $order->id);
    }

    private function serverKey(): string
    {
        return trim((string) config('meurasa.payment.midtrans.server_key'));
    }

    private function production(): bool
    {
        return (bool) config('meurasa.payment.midtrans.is_production');
    }

    private function snapBase(): string
    {
        return $this->production() ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
    }

    private function apiBase(): string
    {
        return $this->production() ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com';
    }
}
