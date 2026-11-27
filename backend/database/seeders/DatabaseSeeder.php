<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * `php artisan db:seed` hanya mengisi DATA REFERENSI (kategori, jenis hewan, tarif kirim) & akun awal.
 * Tidak ada data contoh: produk, pesanan, ulasan, dll. diisi sendiri lewat aplikasi.
 * Seeder hanya menambahkan data yang belum ada; tidak pernah menghapus atau menimpa isi MongoDB.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(ReferenceDataSeeder::class);
    }
}
