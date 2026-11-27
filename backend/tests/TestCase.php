<?php

namespace Tests;

use App\Models\User;
use App\Services\AuthService;
use Database\Seeders\ReferenceDataSeeder;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\DB;

/**
 * Feature test berjalan pada MongoDB lokal sungguhan di database terpisah (`*_test`).
 * Database dikosongkan sebelum tiap tes; pengaman di bawah menolak menghapus database yang bukan database tes.
 */
abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $name = (string) config('database.connections.mongodb.database');
        if (! str_ends_with($name, '_test')) {
            $this->fail("Menolak menjalankan tes pada database '{$name}'. Nama database tes harus berakhiran _test (lihat phpunit.xml).");
        }
        DB::connection('mongodb')->getMongoClient()->selectDatabase($name)->drop();
        $this->seed(ReferenceDataSeeder::class);
    }

    protected function loginAs(User $user): static
    {
        return $this->withToken(app(AuthService::class)->issueToken($user));
    }

    protected function owner(): User
    {
        return User::query()->where('role', 'penjual')->firstOrFail();
    }

    protected function admin(): User
    {
        return User::query()->where('role', 'admin')->firstOrFail();
    }

    protected function buyer(string $email = 'budi@example.com'): User
    {
        return User::create([
            'name' => 'Budi Santoso', 'email' => $email, 'phone' => '081234567890', 'role' => 'pembeli',
            'password' => \Illuminate\Support\Facades\Hash::make('rahasia123'), 'status' => 'aktif', 'joined' => '2026-01-01',
        ]);
    }

    /** Payload produk valid untuk POST /api/products. */
    protected function productPayload(array $over = []): array
    {
        return array_replace_recursive([
            'name' => 'Pakan Kucing Uji 1 kg', 'brand' => 'Uji', 'sku' => 'TST-'.random_int(1000, 9999), 'animal' => 'kucing', 'category' => 'makanan',
            'price' => 50000, 'stock' => 10, 'weight' => '1 kg', 'description' => 'Produk uji.', 'status' => 'aktif', 'images' => [],
            'ship' => ['grams' => 1000, 'l' => 20, 'w' => 15, 'h' => 10, 'simulated' => true],
        ], $over);
    }
}
