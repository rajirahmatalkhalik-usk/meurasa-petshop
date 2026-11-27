<?php

namespace Database\Seeders;

use App\Models\Animal;
use App\Models\Category;
use App\Models\Setting;
use App\Models\ShippingConfig;
use App\Models\Shop;
use App\Models\User;
use App\Support\Clock;
use App\Support\Domain;
use App\Support\Indexes;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Data referensi/konfigurasi yang dibutuhkan agar aplikasi dapat berjalan dari database kosong:
 * kategori, jenis hewan, konfigurasi ongkir, pengaturan website, profil toko, serta akun admin & pemilik toko awal
 * (kredensial dari .env). Idempoten: data yang sudah ada TIDAK ditimpa dan tidak ada yang dihapus.
 */
class ReferenceDataSeeder extends Seeder
{
    public function run(): void
    {
        Indexes::ensure();

        $dir = __DIR__.'/data/reference';
        foreach (json_decode(file_get_contents("$dir/categories.json"), true) as $c) {
            $this->insertOnce(Category::class, $c['id'], ['name' => $c['name'], 'status' => $c['status']]);
        }
        foreach (json_decode(file_get_contents("$dir/animals.json"), true) as $a) {
            $this->insertOnce(Animal::class, $a['id'], ['name' => $a['name'], 'image' => $a['image'], 'blurb' => $a['blurb'], 'status' => $a['status']]);
        }
        $this->insertOnce(ShippingConfig::class, 'default', json_decode(file_get_contents("$dir/shipping.json"), true));
        $this->insertOnce(Setting::class, 'site', config('meurasa.settings'));

        $this->seedAccountsAndShop();
        $this->command?->info('Data referensi siap. Admin: '.config('meurasa.seed.admin.email').' · Pemilik toko: '.config('meurasa.seed.owner.email'));
    }

    private function seedAccountsAndShop(): void
    {
        $a = config('meurasa.seed.admin');
        $o = config('meurasa.seed.owner');

        $shop = Shop::query()->orderBy('_id')->first();
        $shopId = $shop?->id;
        if (! $shop) {
            $shop = Shop::create(config('meurasa.shop') + ['ownerId' => 0]);
            $shopId = $shop->id;
        }

        $owner = User::query()->where('email', mb_strtolower($o['email']))->first() ?? User::create([
            'name' => $o['name'], 'email' => mb_strtolower($o['email']), 'phone' => $o['phone'], 'role' => 'penjual',
            'password' => Hash::make($o['password']), 'status' => 'aktif', 'joined' => Clock::today(),
            'shopId' => $shopId, 'staffRole' => 'pemilik', 'perms' => Domain::ALL_PERMS, 'notifPrefs' => Domain::NOTIF_DEFAULT_PREFS,
        ]);
        if (! $shop->ownerId) {
            $shop->ownerId = $owner->id;
            $shop->save();
        }

        if (! User::query()->where('email', mb_strtolower($a['email']))->exists()) {
            User::create([
                'name' => $a['name'], 'email' => mb_strtolower($a['email']), 'phone' => $a['phone'], 'role' => 'admin',
                'password' => Hash::make($a['password']), 'status' => 'aktif', 'joined' => Clock::today(), 'notifPrefs' => Domain::NOTIF_DEFAULT_PREFS,
            ]);
        }
    }

    /** Buat dokumen hanya jika belum ada. */
    private function insertOnce(string $model, string|int $id, array $attrs): void
    {
        if (! $model::maybe($id)) {
            $model::create(['_id' => $id] + $attrs);
        }
    }
}
