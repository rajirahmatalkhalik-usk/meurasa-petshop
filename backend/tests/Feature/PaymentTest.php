<?php

namespace Tests\Feature;

use App\Models\Address;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** Midtrans diuji dengan Http::fake — tidak ada panggilan jaringan sungguhan. */
class PaymentTest extends TestCase
{
    private const SERVER_KEY = 'SB-Mid-server-TEST';

    private function midtrans(): void
    {
        config([
            'meurasa.payment.driver' => 'midtrans',
            'meurasa.payment.midtrans.server_key' => self::SERVER_KEY,
            'meurasa.payment.midtrans.client_key' => 'SB-Mid-client-TEST',
            'meurasa.payment.midtrans.is_production' => false,
        ]);
    }

    /** @return array{0:\App\Models\User,1:int,2:string} buyer, productId, orderId (transfer, menunggu pembayaran) */
    private function orderWaitingPayment(string $method = 'ambil', string $payment = 'bca'): array
    {
        $pid = $this->loginAs($this->owner())->postJson('/api/products', $this->productPayload(['sku' => 'PAY-'.strtoupper(substr(uniqid(), -6)), 'price' => 100000, 'stock' => 5]))->json('data.id');
        // Satu pembeli per tes: panggilan kedua memakai ulang akun yang sama (email unik).
        $buyer = \App\Models\User::query()->where('email', 'budi@example.com')->first() ?? $this->buyer();
        $district = collect(\App\Models\ShippingConfig::current()->districts)->firstWhere('zone', 'banda');
        $address = Address::create(['userId' => $buyer->id, 'label' => 'Rumah', 'recipient' => 'Budi', 'phone' => '081234567890', 'street' => 'Jl. Uji 1',
            'district' => $district['name'], 'city' => $district['city'], 'postal' => '23111', 'primary' => true]);
        $this->loginAs($buyer)->postJson('/api/cart/items', ['productId' => $pid, 'qty' => 2])->assertOk();
        $oid = $this->loginAs($buyer)->postJson('/api/orders', ['addressId' => $address->id, 'methodId' => $method, 'payment' => $payment])->assertCreated()->json('data.id');

        return [$buyer, $pid, $oid];
    }

    private function notif(string $oid, string $status, array $over = []): array
    {
        $order = Order::lookup(preg_replace('/-\d$/', '', $oid));   // order_id Midtrans bisa berakhiran -2, -3 (ganti kanal)
        $n = array_replace(['order_id' => $oid, 'status_code' => '200', 'gross_amount' => number_format($order->total(), 2, '.', ''),
            'transaction_status' => $status, 'payment_type' => 'qris', 'fraud_status' => 'accept'], $over);
        $n['signature_key'] = $over['signature_key'] ?? hash('sha512', $n['order_id'].$n['status_code'].$n['gross_amount'].self::SERVER_KEY);

        return $n;
    }

    private function fakeVa(string $va = '123456789012'): void
    {
        Http::fake(['api.sandbox.midtrans.com/v2/charge' => Http::response([
            'status_code' => '201', 'status_message' => 'Success, Bank Transfer transaction is created', 'transaction_id' => 'tx-1',
            'payment_type' => 'bank_transfer', 'transaction_status' => 'pending', 'va_numbers' => [['bank' => 'bca', 'va_number' => $va]],
            'expiry_time' => '2030-01-02 10:00:00',
        ])]);
    }

    public function test_tagihan_va_dibuat_dari_nominal_database_dan_dipakai_ulang(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->fakeVa();

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment", ['gross_amount' => 1])->assertOk()
            ->assertJsonPath('data.kind', 'va')->assertJsonPath('data.vaNumber', '123456789012')->assertJsonPath('data.channel', 'bca');
        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk()->assertJsonPath('data.vaNumber', '123456789012');

        Http::assertSentCount(1);   // permintaan kedua memakai tagihan tersimpan
        Http::assertSent(function ($req) use ($oid) {
            return $req->hasHeader('Authorization', 'Basic '.base64_encode(self::SERVER_KEY.':'))
                && $req['payment_type'] === 'bank_transfer' && $req['bank_transfer']['bank'] === 'bca'
                && $req['transaction_details']['order_id'] === $oid
                && $req['transaction_details']['gross_amount'] === Order::lookup($oid)->total()
                && $req['custom_expiry'] === ['expiry_duration' => 24, 'unit' => 'hour'];
        });

        $snap = $this->loginAs($buyer)->getJson('/api/bootstrap')->assertOk();
        $snap->assertJsonPath('data.db.orders.0.paymentInfo.vaNumber', '123456789012');
        $this->assertStringNotContainsString('paymentRefs', $snap->getContent());
    }

    public function test_permata_dan_gerai_memakai_field_respons_masing_masing(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment('ambil', 'permata');
        $this->midtrans();
        // Satu stub untuk dua permintaan: Http::fake kedua tidak menimpa yang pertama, jadi jawaban dipilih per payment_type.
        Http::fake(['api.sandbox.midtrans.com/v2/charge' => fn ($r) => Http::response($r['payment_type'] === 'cstore'
            ? ['status_code' => '201', 'transaction_id' => 't3', 'payment_code' => '1234567890123456', 'store' => 'alfamart', 'expiry_time' => '2030-01-02 10:00:00']
            : ['status_code' => '201', 'transaction_id' => 't2', 'permata_va_number' => '8778001234567890', 'expiry_time' => '2030-01-02 10:00:00'])]);
        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk()->assertJsonPath('data.vaNumber', '8778001234567890');
        Http::assertSent(fn ($r) => $r['payment_type'] === 'permata' && ! isset($r['bank_transfer']));

        [$buyer2, , $oid2] = $this->orderWaitingPayment('ambil', 'alfamart');
        $this->loginAs($buyer2)->postJson("/api/orders/{$oid2}/payment")->assertOk()
            ->assertJsonPath('data.kind', 'store')->assertJsonPath('data.paymentCode', '1234567890123456')->assertJsonPath('data.store', 'alfamart');
        Http::assertSent(fn ($r) => $r['payment_type'] === 'cstore' && $r['cstore']['store'] === 'alfamart');
    }

    public function test_qris_menampilkan_kode_qr_dari_midtrans(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment('ambil', 'qris');
        $this->midtrans();
        Http::fake(['api.sandbox.midtrans.com/v2/charge' => Http::response([
            'status_code' => '201', 'transaction_id' => 'q1', 'payment_type' => 'qris', 'qr_string' => '000201010212QRDATA',
            'actions' => [['name' => 'generate-qr-code', 'method' => 'GET', 'url' => 'https://api.sandbox.midtrans.com/v2/qris/q1/qr-code']],
            'expiry_time' => '2030-01-02 10:00:00',
        ])]);

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk()
            ->assertJsonPath('data.kind', 'qr')->assertJsonPath('data.qrString', '000201010212QRDATA')
            ->assertJsonPath('data.qrUrl', 'https://api.sandbox.midtrans.com/v2/qris/q1/qr-code');
        Http::assertSent(fn ($r) => $r['payment_type'] === 'qris' && $r['qris']['acquirer'] === 'gopay' && $r['custom_expiry']['expiry_duration'] === 24);
    }

    public function test_charge_ditolak_midtrans_meski_http_200_tidak_menyimpan_tagihan(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        Http::fake(['api.sandbox.midtrans.com/v2/charge' => Http::response(['status_code' => '402', 'status_message' => 'Payment channel is not activated.'])]);

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertStatus(502)->assertJsonFragment(['message' => 'Midtrans menolak pembayaran Virtual Account BCA (402): Payment channel is not activated.. Pastikan kanal ini aktif di akun Midtrans Anda.']);
        $this->assertNull(Order::lookup($oid)->paymentInfo);
    }

    public function test_bsi_dan_seabank_memakai_snap_terbatas_satu_kanal(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment('ambil', 'bsi');
        $this->midtrans();
        Http::fake(['app.sandbox.midtrans.com/snap/v1/transactions' => Http::response(['token' => 'tok-123', 'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v4/redirection/tok-123'], 201)]);

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk()
            ->assertJsonPath('data.kind', 'redirect')->assertJsonPath('data.redirectUrl', 'https://app.sandbox.midtrans.com/snap/v4/redirection/tok-123');
        Http::assertSent(fn ($r) => $r['enabled_payments'] === ['bsi_va'] && $r['transaction_details']['gross_amount'] === Order::lookup($oid)->total());
        $this->assertStringNotContainsString('paymentSnapToken', $this->loginAs($buyer)->getJson('/api/bootstrap')->getContent());   // token mentah tidak ikut snapshot
    }

    public function test_kanal_snap_bisa_dimatikan(): void
    {
        config(['meurasa.payment.snap_channels' => false]);
        $this->assertNotContains('bsi', array_column(app(\App\Services\MidtransClient::class)->channels(), 'id'));
        $this->loginAs($this->buyer())->postJson('/api/orders', ['addressId' => 1, 'methodId' => 'ambil', 'payment' => 'bsi'])->assertStatus(422);
    }

    public function test_orang_lain_tidak_bisa_meminta_tagihan_dan_cod_tidak_perlu(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->loginAs($this->buyer('lain@example.com'))->postJson("/api/orders/{$oid}/payment")->assertForbidden();

        [$b2, , $cod] = $this->orderWaitingPayment('ambil', 'cod');
        $this->assertSame('diproses', Order::lookup($cod)->status);
        $this->loginAs($b2)->postJson("/api/orders/{$cod}/payment")->assertStatus(409);
    }

    public function test_ganti_kanal_membatalkan_tagihan_lama_dan_notifikasi_lama_tidak_membatalkan_pesanan(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        Http::fake([
            'api.sandbox.midtrans.com/v2/charge' => Http::sequence()
                ->push(['status_code' => '201', 'transaction_id' => 'a', 'va_numbers' => [['bank' => 'bca', 'va_number' => '111']], 'expiry_time' => '2030-01-02 10:00:00'])
                ->push(['status_code' => '201', 'transaction_id' => 'b', 'payment_code' => '999', 'store' => 'indomaret', 'expiry_time' => '2030-01-02 10:00:00']),
            'api.sandbox.midtrans.com/v2/*/cancel' => Http::response(['status_code' => '200']),
            'api.sandbox.midtrans.com/v2/*/status' => Http::response(['status_code' => '201', 'transaction_status' => 'pending']),
        ]);

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk();
        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment", ['channel' => 'indomaret'])->assertOk()->assertJsonPath('data.paymentCode', '999');

        Http::assertSent(fn ($r) => str_contains($r->url(), "/v2/{$oid}/cancel"));
        Http::assertSent(fn ($r) => str_contains($r->url(), '/v2/charge') && ($r['transaction_details']['order_id'] ?? null) === "{$oid}-2");
        $this->assertSame('Indomaret', Order::lookup($oid)->payment);

        // Midtrans mengirim "cancel" untuk tagihan lama (yang kita batalkan sendiri): pesanan tetap menunggu.
        $this->flushHeaders()->postJson('/api/payments/midtrans/notification', $this->notif($oid, 'cancel'))->assertOk();
        $this->assertSame('menunggu_pembayaran', Order::lookup($oid)->status);

        // Notifikasi pembayaran untuk tagihan terbaru melunasi pesanan.
        $this->flushHeaders()->postJson('/api/payments/midtrans/notification', $this->notif("{$oid}-2", 'settlement', ['payment_type' => 'cstore']))->assertOk();
        $this->assertSame('diproses', Order::lookup($oid)->status);
    }

    public function test_charge_gagal_tidak_meninggalkan_referensi_dan_tidak_membatalkan_tagihan_lama(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        Http::fake([
            'api.sandbox.midtrans.com/v2/charge' => Http::sequence()
                ->push(['status_code' => '201', 'transaction_id' => 'a', 'va_numbers' => [['bank' => 'bca', 'va_number' => '111']], 'expiry_time' => '2030-01-02 10:00:00'])
                ->push(['status_code' => '402', 'status_message' => 'Payment channel is not activated.']),
            'api.sandbox.midtrans.com/v2/*/status' => Http::response(['status_code' => '201', 'transaction_status' => 'pending']),
            'api.sandbox.midtrans.com/v2/*/cancel' => Http::response(['status_code' => '200']),
        ]);

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk();
        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment", ['channel' => 'bri'])->assertStatus(502);

        $o = Order::lookup($oid);
        $this->assertSame([$oid], array_values((array) $o->paymentRefs));   // referensi gagal tidak tersimpan
        $this->assertSame('111', $o->paymentInfo['vaNumber']);              // VA lama tetap berlaku
        Http::assertNotSent(fn ($r) => str_contains($r->url(), '/cancel'));
    }

    public function test_ganti_kanal_saat_tagihan_lama_sudah_lunas_tidak_membuat_tagihan_baru(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->fakeVa();
        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk();
        $total = Order::lookup($oid)->total();
        Http::fake(['api.sandbox.midtrans.com/v2/*/status' => Http::response(['status_code' => '200', 'order_id' => $oid,
            'gross_amount' => number_format($total, 2, '.', ''), 'transaction_status' => 'settlement', 'payment_type' => 'bank_transfer'])]);

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment", ['channel' => 'indomaret'])->assertStatus(409);
        $this->assertSame('diproses', Order::lookup($oid)->status);
        Http::assertNotSent(fn ($r) => str_contains($r->url(), '/v2/charge'));   // tidak ada tagihan kedua
    }

    public function test_snap_ditolak_403_memberi_petunjuk_dan_payload_berisi_finish_url(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment('ambil', 'bsi');
        $this->midtrans();
        config(['meurasa.frontend_url' => 'http://localhost:5173/']);
        Http::fake(['app.sandbox.midtrans.com/snap/v1/transactions' => Http::response(['error' => 'Access denied'], 403)]);

        $res = $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertStatus(503);
        $this->assertStringContainsString('Access denied', $res->json('message'));
        $this->assertStringContainsString('MIDTRANS_SNAP_CHANNELS=false', $res->json('message'));
        Http::assertSent(fn ($r) => $r['callbacks']['finish'] === "http://localhost:5173/#/bayar/{$oid}");
        $this->assertEmpty((array) Order::lookup($oid)->paymentRefs);
    }

    public function test_key_sandbox_di_mode_production_ditolak_sebelum_memanggil_midtrans(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        config(['meurasa.payment.midtrans.is_production' => true]);
        Http::fake();

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertStatus(503);
        Http::assertNothingSent();
        $this->assertFalse(app(\App\Services\MidtransClient::class)->publicConfig()['configured']);
    }

    public function test_webhook_tanda_tangan_palsu_ditolak(): void
    {
        [, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->flushHeaders()->postJson('/api/payments/midtrans/notification', $this->notif($oid, 'settlement', ['signature_key' => 'palsu']))->assertForbidden();
        $this->assertSame('menunggu_pembayaran', Order::lookup($oid)->status);
    }

    public function test_webhook_settlement_melunasi_dan_idempoten(): void
    {
        [, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->flushHeaders()->postJson('/api/payments/midtrans/notification', $this->notif($oid, 'settlement'))->assertOk();
        $this->flushHeaders()->postJson('/api/payments/midtrans/notification', $this->notif($oid, 'settlement'))->assertOk();

        $o = Order::lookup($oid);
        $this->assertSame('diproses', $o->status);
        $this->assertCount(1, array_filter((array) $o->timeline, fn ($t) => $t['status'] === 'Pembayaran diterima'));
    }

    public function test_webhook_nominal_tidak_cocok_diabaikan(): void
    {
        [, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->flushHeaders()->postJson('/api/payments/midtrans/notification', $this->notif($oid, 'settlement', ['gross_amount' => '1.00']))->assertOk();   // 200 agar tidak diulang, tetapi tidak diterapkan
        $this->assertSame('menunggu_pembayaran', Order::lookup($oid)->status);
    }

    public function test_webhook_expire_membatalkan_dan_mengembalikan_stok(): void
    {
        [, $pid, $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->assertSame(3, Product::lookup($pid)->stock);
        $this->flushHeaders()->postJson('/api/payments/midtrans/notification', $this->notif($oid, 'expire'))->assertOk();

        $this->assertSame('dibatalkan', Order::lookup($oid)->status);
        $this->assertSame(5, Product::lookup($pid)->stock);
        // Settlement terlambat tidak menghidupkan pesanan yang sudah dibatalkan.
        $this->flushHeaders()->postJson('/api/payments/midtrans/notification', $this->notif($oid, 'settlement'))->assertOk();
        $this->assertSame('dibatalkan', Order::lookup($oid)->status);
    }

    public function test_order_tak_dikenal_dibalas_200_agar_tidak_diulang(): void
    {
        $this->midtrans();
        $n = ['order_id' => 'MRS-000000-0000', 'status_code' => '200', 'gross_amount' => '1000.00', 'transaction_status' => 'settlement'];
        $n['signature_key'] = hash('sha512', $n['order_id'].'2001000.00'.self::SERVER_KEY);
        $this->postJson('/api/payments/midtrans/notification', $n)->assertOk();
    }

    public function test_sync_memakai_status_api_midtrans(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->fakeVa();
        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk();
        $total = Order::lookup($oid)->total();
        Http::fake(['api.sandbox.midtrans.com/v2/*' => Http::response(['status_code' => '200', 'order_id' => $oid, 'gross_amount' => number_format($total, 2, '.', ''), 'transaction_status' => 'settlement', 'payment_type' => 'qris'])]);

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment-sync")->assertOk()->assertJsonPath('data.status', 'diproses');
    }

    public function test_sync_transaksi_belum_ada_mengembalikan_pesan_midtrans(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->fakeVa();
        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment")->assertOk();
        Http::fake(['api.sandbox.midtrans.com/v2/*' => Http::response(['status_code' => '404', 'status_message' => "Transaction doesn't exist."], 404)]);

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/payment-sync")->assertOk()
            ->assertJsonPath('data.status', 'menunggu_pembayaran')
            ->assertJsonPath('data.midtrans.status_message', "Transaction doesn't exist.");
    }

    public function test_simulasi_pembayaran_dimatikan_pada_driver_midtrans(): void
    {
        [$buyer, , $oid] = $this->orderWaitingPayment();
        $this->midtrans();
        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/pay")->assertForbidden();
        $this->assertSame('menunggu_pembayaran', Order::lookup($oid)->status);
    }

    public function test_perintah_kedaluwarsa_membatalkan_pesanan_lama(): void
    {
        [, $pid, $oid] = $this->orderWaitingPayment();   // driver simulation: tanpa panggilan Midtrans
        $o = Order::lookup($oid);
        $o->createdAt = \App\Support\Clock::iso(\App\Support\Clock::now()->subHours(30));
        $o->save();

        $this->artisan('orders:expire-unpaid')->assertSuccessful();

        $this->assertSame('dibatalkan', Order::lookup($oid)->status);
        $this->assertSame(5, Product::lookup($pid)->stock);
    }
}
