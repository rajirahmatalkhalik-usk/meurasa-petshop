<?php

namespace Tests\Feature;

use Tests\TestCase;

class ProductApiTest extends TestCase
{
    public function test_database_awal_kosong_tanpa_produk(): void
    {
        $this->getJson('/api/products')->assertOk()->assertJsonPath('meta.total', 0);
        $boot = $this->getJson('/api/bootstrap')->assertOk()->json('data.db');
        $this->assertSame([], $boot['products']);
        $this->assertNotEmpty($boot['categories']);   // data referensi tersedia
        $this->assertNotEmpty($boot['shipping']['districts']);
    }

    public function test_crud_produk_oleh_pemilik(): void
    {
        $owner = $this->owner();
        $id = $this->loginAs($owner)->postJson('/api/products', $this->productPayload(['sku' => 'CRUD-1']))->assertCreated()->json('data.id');
        $this->assertIsInt($id);

        $this->loginAs($owner)->putJson("/api/products/{$id}", $this->productPayload(['sku' => 'CRUD-1', 'name' => 'Nama Baru Produk', 'price' => 65000]))
            ->assertOk()->assertJsonPath('data.price', 65000);
        $this->loginAs($owner)->patchJson("/api/products/{$id}/stock", ['stock' => 3])->assertOk()->assertJsonPath('data.stock', 3);
        $this->getJson("/api/products/{$id}")->assertOk()->assertJsonPath('data.name', 'Nama Baru Produk');
        $this->loginAs($owner)->deleteJson("/api/products/{$id}")->assertOk();
        $this->getJson("/api/products/{$id}")->assertNotFound();
    }

    public function test_validasi_dan_otorisasi(): void
    {
        $this->loginAs($this->owner())->postJson('/api/products', $this->productPayload(['price' => 10]))->assertStatus(422);
        $this->loginAs($this->owner())->postJson('/api/products', $this->productPayload(['category' => 'tidak-ada']))->assertStatus(422);
        $this->loginAs($this->buyer())->postJson('/api/products', $this->productPayload())->assertForbidden();
        // loginAs() menempelkan header Authorization pada instance tes; buang dulu agar benar-benar tamu.
        $this->flushHeaders()->postJson('/api/products', $this->productPayload())->assertUnauthorized();
    }

    public function test_pencarian_filter_urutan_dan_paginasi(): void
    {
        $o = $this->owner();
        foreach ([['Alpha Kucing', 'kucing', 'makanan', 30000, 'A1'], ['Beta Burung', 'burung', 'makanan', 20000, 'B1'], ['Gamma Kucing', 'kucing', 'mainan', 90000, 'G1']] as [$n, $a, $c, $p, $s]) {
            $this->loginAs($o)->postJson('/api/products', $this->productPayload(['name' => $n.' Produk', 'animal' => $a, 'category' => $c, 'price' => $p, 'sku' => $s]))->assertCreated();
        }
        $this->getJson('/api/products?q=beta')->assertJsonPath('meta.total', 1);
        $this->getJson('/api/products?animal=kucing')->assertJsonPath('meta.total', 2);
        $this->getJson('/api/products?category=mainan&animal=kucing')->assertJsonPath('meta.total', 1);
        $this->getJson('/api/products?max_price=30000&sort=termurah')->assertJsonPath('data.0.sku', 'B1');
        $r = $this->getJson('/api/products?per_page=2&page=2')->assertOk();
        $this->assertCount(1, $r->json('data'));
        $this->assertSame(2, $r->json('meta.last_page'));
    }
}
