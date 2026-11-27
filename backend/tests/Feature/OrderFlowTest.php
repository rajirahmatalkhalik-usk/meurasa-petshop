<?php

namespace Tests\Feature;

use App\Models\Address;
use App\Models\Product;
use App\Models\Voucher;
use Tests\TestCase;

class OrderFlowTest extends TestCase
{
    private function setup_world(): array
    {
        $productId = $this->loginAs($this->owner())->postJson('/api/products', $this->productPayload(['sku' => 'FLOW-1', 'price' => 100000, 'stock' => 5]))->json('data.id');
        $buyer = $this->buyer();
        $district = collect(\App\Models\ShippingConfig::current()->districts)->firstWhere('zone', 'banda');
        $address = Address::create(['userId' => $buyer->id, 'label' => 'Rumah', 'recipient' => 'Budi', 'phone' => '081234567890', 'street' => 'Jl. Uji 1',
            'district' => $district['name'], 'city' => $district['city'], 'postal' => '23111', 'primary' => true]);

        return [$buyer, $productId, $address];
    }

    public function test_alur_checkout_bayar_kirim_selesai_ulas(): void
    {
        [$buyer, $pid, $address] = $this->setup_world();

        $this->loginAs($buyer)->postJson('/api/cart/items', ['productId' => $pid, 'qty' => 2])->assertOk();
        $order = $this->loginAs($buyer)->postJson('/api/orders', ['addressId' => $address->id, 'methodId' => 'meurasa-ba', 'payment' => 'bca'])->assertCreated();
        $oid = $order->json('data.id');
        $this->assertMatchesRegularExpression('/^MRS-\d{6}-\d{4}$/', $oid);
        $order->assertJsonPath('data.status', 'menunggu_pembayaran');

        $this->assertSame(3, Product::lookup($pid)->stock);                       // stok berkurang
        $this->loginAs($buyer)->getJson('/api/bootstrap')->assertJsonPath('data.db.cart', []); // keranjang dikosongkan

        $this->loginAs($buyer)->postJson("/api/orders/{$oid}/pay")->assertOk()->assertJsonPath('data.status', 'diproses');
        $owner = $this->owner();
        $this->loginAs($owner)->patchJson("/api/orders/{$oid}/status", ['status' => 'dikemas'])->assertOk();
        $this->loginAs($owner)->patchJson("/api/orders/{$oid}/status", ['status' => 'dikirim'])->assertStatus(422);            // resi wajib
        $this->loginAs($owner)->patchJson("/api/orders/{$oid}/status", ['status' => 'dikirim', 'resi' => 'MRK123456'])->assertOk();
        $this->loginAs($buyer)->patchJson("/api/orders/{$oid}/status", ['status' => 'selesai'])->assertOk();

        $this->loginAs($buyer)->postJson('/api/reviews', ['productId' => $pid, 'orderId' => $oid, 'rating' => 5, 'text' => 'Produk sangat bagus dan sesuai.'])->assertCreated();
        $this->loginAs($buyer)->postJson('/api/reviews', ['productId' => $pid, 'orderId' => $oid, 'rating' => 5, 'text' => 'Produk sangat bagus dan sesuai.'])->assertStatus(409);
    }

    public function test_stok_tidak_cukup_dan_pembatalan_mengembalikan_stok(): void
    {
        [$buyer, $pid, $address] = $this->setup_world();
        $this->loginAs($buyer)->postJson('/api/cart/items', ['productId' => $pid, 'qty' => 5])->assertOk();
        $oid = $this->loginAs($buyer)->postJson('/api/orders', ['addressId' => $address->id, 'methodId' => 'ambil', 'payment' => 'bca'])->assertCreated()->json('data.id');
        $this->assertSame(0, Product::lookup($pid)->stock);

        $this->loginAs($this->owner())->patchJson("/api/orders/{$oid}/status", ['status' => 'dibatalkan'])->assertOk();
        $this->assertSame(5, Product::lookup($pid)->stock);

        $this->loginAs($buyer)->postJson('/api/cart/items', ['productId' => $pid, 'qty' => 1])->assertOk();
        $this->loginAs($buyer)->postJson('/api/orders', ['addressId' => 999999, 'methodId' => 'ambil', 'payment' => 'bca'])->assertStatus(422);
    }

    public function test_diskon_dihitung_server_dan_pembeli_tidak_bisa_ubah_status_sembarangan(): void
    {
        [$buyer, $pid, $address] = $this->setup_world();
        Voucher::create(['code' => 'UJI10', 'type' => 'persen', 'value' => 10, 'minSpend' => 0, 'start' => '2020-01-01', 'end' => '2099-12-31', 'active' => true, 'used' => 0, 'desc' => '']);
        $this->loginAs($buyer)->postJson('/api/cart/items', ['productId' => $pid, 'qty' => 1])->assertOk();
        $o = $this->loginAs($buyer)->postJson('/api/orders', ['addressId' => $address->id, 'methodId' => 'ambil', 'payment' => 'bca', 'voucher' => 'uji10'])->assertCreated();
        $o->assertJsonPath('data.discount', 10000)->assertJsonPath('data.voucher', 'UJI10');

        $this->loginAs($buyer)->patchJson('/api/orders/'.$o->json('data.id').'/status', ['status' => 'selesai'])->assertForbidden();
        $this->loginAs($this->buyer('lain@example.com'))->getJson('/api/orders/'.$o->json('data.id'))->assertNotFound();
    }
}
