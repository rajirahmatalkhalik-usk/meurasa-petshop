# Meurasa Pet Shop — Full-Stack (React + Laravel + MongoDB)

Aplikasi toko perlengkapan hewan kecil. Frontend React/TypeScript (UI tidak diubah) kini terhubung ke **REST API Laravel** yang menyimpan semua data di **MongoDB lokal** (MongoDB Community Server). Tidak ada MySQL/SQLite dan tidak ada migrasi SQL.

```
Meurasa_petShop/
├── backend/    Laravel 12 + mongodb/laravel-mongodb  (REST API, port 8000)
└── frontend/   React 18 + Vite + Tailwind 4          (UI, port 5173)
```

> **Status pengujian (jujur):** lingkungan tempat kode ini ditulis tidak punya akses Packagist/npm, `mongod`, maupun ekstensi PHP `mongodb`. Karena itu `composer install`, `php artisan test`, `vite`/`tsc` penuh, dan uji end-to-end di browser **belum dijalankan di sana**. Yang sudah diverifikasi: seluruh file PHP lolos `php -l`; algoritma ongkir & voucher PHP dicocokkan dengan implementasi TypeScript asli pada 800 kasus acak (0 selisih); frontend dicek tipe dengan stub tipe React (tanpa error tipe di kode aplikasi). Ikuti bagian [Uji & verifikasi](#uji--verifikasi) di mesin Anda untuk memastikan semuanya berjalan.

---

## 1. Kebutuhan

| Komponen | Versi |
|---|---|
| PHP | ≥ 8.2 dengan ekstensi `mongodb` (≥ 1.21), `mbstring`, `openssl`, `json`, `curl`, `fileinfo` |
| Composer | 2.x |
| MongoDB Community Server | 6.0 / 7.0 / 8.0 (lokal, port 27017) |
| Node.js | ≥ 18 (disarankan 20/22) dan npm |

## 2. Instalasi PHP, Composer, ekstensi MongoDB

**Windows:** pasang PHP (mis. via XAMPP atau zip php.net), lalu unduh `php_mongodb.dll` yang cocok dengan versi PHP/TS/arsitektur dari <https://pecl.php.net/package/mongodb>, taruh di folder `ext/`, tambahkan `extension=mongodb` ke `php.ini`. Pasang Composer dari <https://getcomposer.org>.

**Ubuntu/Debian:**
```bash
sudo apt install php php-cli php-mbstring php-xml php-curl php-dev php-pear composer
sudo pecl install mongodb
echo "extension=mongodb.so" | sudo tee /etc/php/$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')/mods-available/mongodb.ini
sudo phpenmod mongodb
```

**macOS (Homebrew):** `brew install php composer` lalu `pecl install mongodb`.

Verifikasi: `php -m | grep mongodb` harus menampilkan `mongodb`.

## 3. Instalasi & menjalankan MongoDB lokal

1. Unduh **MongoDB Community Server** dari <https://www.mongodb.com/try/download/community> dan pasang (Windows: centang "Install as a Service").
2. Pastikan berjalan di `127.0.0.1:27017`:
   - Windows: service `MongoDB` berstatus Running.
   - Linux: `sudo systemctl enable --now mongod`
   - macOS: `brew services start mongodb-community`
3. Cek: `mongosh --eval "db.runCommand({ ping: 1 })"` → `{ ok: 1 }`.

Database `meurasa_petshop` dibuat otomatis saat data pertama ditulis. Tidak ada migrasi: koleksi dan indeks dibuat oleh seeder.

## 4. Backend (Laravel)

```bash
cd backend
composer install
cp .env.example .env          # Windows: copy .env.example .env
php artisan key:generate
```

### Konfigurasi `.env`

```env
DB_CONNECTION=mongodb
DB_HOST=127.0.0.1
DB_PORT=27017
DB_DATABASE=meurasa_petshop
# bila MongoDB memakai autentikasi:
# DB_USERNAME=...  DB_PASSWORD=...  DB_AUTH_SOURCE=admin
# atau satu URI (mis. Atlas):  DB_URI=mongodb://user:pass@host:27017/?authSource=admin

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
SEED_ADMIN_EMAIL=admin@meurasa.id      # akun awal – GANTI sandinya
SEED_ADMIN_PASSWORD=admin12345
SEED_OWNER_EMAIL=penjual@meurasa.id
SEED_OWNER_PASSWORD=penjual12345
STAFF_INITIAL_PASSWORD=GantiSandi123   # sandi awal staf baru
```

### Mengisi database (awalnya kosong)

```bash
php artisan db:seed
```

Ini **hanya** mengisi data referensi (kategori, jenis hewan, tarif & wilayah ongkir, pengaturan situs, profil toko) dan dua akun awal (admin & pemilik toko) dari `.env`. **Tidak ada produk, pesanan, ulasan, dll.** — data operasional dibuat lewat aplikasi. Seeder idempoten (aman diulang, tidak menimpa data).

Proyek ini tidak menyertakan data contoh (dummy). Profil toko awal memakai `SHOP_*` di `.env` bila diisi, dengan kontak kosong secara bawaan; lengkapi lewat dashboard penjual.

### Menjalankan

```bash
php artisan serve        # http://127.0.0.1:8000
```
Cek: `curl http://127.0.0.1:8000/api/health` → `success: true` bila MongoDB terhubung; bila tidak, balasan 503 dengan pesan jelas.

## 5. Frontend

```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://127.0.0.1:8000/api
npm run dev              # http://127.0.0.1:5173
```
Build produksi: `npm run build` (menjalankan `tsc --noEmit` lalu `vite build`).

> Aset logo `/brand/logo-*.png` dan `/brand/favicon.png` dirujuk oleh UI tetapi tidak ada di berkas zip asli; letakkan di `frontend/public/brand/` (sama seperti proyek asli).

Tidak ada data operasional di `localStorage`; hanya token sesi (`meurasa-token`). Keranjang/wishlist tamu hidup di memori dan digabung ke akun saat login.

## 5b. Pembayaran (Midtrans Core API, tampilan sendiri)

Pembeli memilih kanal di checkout; nomor VA / kode gerai tampil di halaman web ini sendiri (tanpa popup Snap). Batas bayar **24 jam** (`PAYMENT_EXPIRY_HOURS`). **COD** tetap ada dan tidak melewati Midtrans.

| Kanal | Cara | Catatan |
|---|---|---|
| BCA, BNI, BRI, CIMB Niaga (VA) | Core API `bank_transfer` | nomor VA tampil di web |
| Permata (VA) | Core API `permata` | nomor VA tampil di web |
| QRIS | Core API `qris` (acquirer GoPay) | kode QR tampil di web; aktifkan QRIS di dashboard Midtrans |
| Alfamart, Indomaret | Core API `cstore` | kode bayar tampil di web |
| **BSI, SeaBank (VA)** | **Snap** terbatas satu kanal | Di dokumentasi Midtrans keduanya hanya tersedia lewat Snap, bukan Core API. Pembeli diarahkan ke halaman Midtrans untuk kanal itu saja. Sembunyikan dengan `MIDTRANS_SNAP_CHANNELS=false`. |

`PAYMENT_DRIVER=simulation` hanya untuk pengembangan tanpa kunci (tidak ada uang berpindah).

1. Buat akun Midtrans, mode **Sandbox**; aktifkan kanal di dashboard. Ambil kunci di *Settings → Access Keys*.
2. Buat Server Key dengan izin: **Core API = Write**, **Expire/Cancel = Write**, Refund = None, **Snap Checkout = Write** hanya bila BSI/SeaBank dipakai (selain itu None).
3. Isi `backend/.env` (Server Key **rahasia**, jangan di-commit atau dibagikan):
   ```env
   PAYMENT_DRIVER=midtrans
   MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx
   MIDTRANS_IS_PRODUCTION=false
   MIDTRANS_SNAP_CHANNELS=true
   FRONTEND_URL=http://localhost:5173   # tujuan kembali setelah bayar di halaman Snap
   PAYMENT_EXPIRY_HOURS=24
   ```
   lalu `php artisan config:clear`. (Client Key tidak diperlukan.)
4. Webhook butuh alamat publik. Untuk lokal: `ngrok http 8000` atau `cloudflared tunnel --url http://127.0.0.1:8000`. Di dashboard Midtrans (*Settings → Payment → Notification URL*) isi:
   `https://<alamat-tunnel>/api/payments/midtrans/notification`
5. Jalankan penjadwal agar pesanan tak dibayar dibatalkan otomatis (stok & voucher kembali): `php artisan schedule:work` (produksi: cron `* * * * * php artisan schedule:run`). Manual: `php artisan orders:expire-unpaid`.
6. Uji dengan *Payment Simulator* Midtrans. Status "lunas" hanya dari webhook/Status API, nominal selalu dari database, tanda tangan SHA-512 diverifikasi, notifikasi ganda idempoten. Pembeli dapat mengganti kanal; tagihan lama dibatalkan dan memakai order_id Midtrans baru (`ORDER`, `ORDER-2`, …).

> Catatan perilaku: bila pembuatan tagihan baru gagal (mis. kanal belum aktif → `402`, atau Snap ditolak → `403 Access denied`), tagihan lama tetap berlaku dan tidak ada order_id "hantu" yang tersimpan. Sebelum mengganti kanal, server memeriksa dulu tagihan lama ke Midtrans agar pembeli tidak membayar dua kali. Key sandbox (`SB-…`) dengan `MIDTRANS_IS_PRODUCTION=true` (atau sebaliknya) ditolak dengan pesan jelas.

> Pengujian otomatis memakai `Http::fake` — integrasi ini belum dicoba ke server Midtrans sungguhan. Uji di Sandbox sebelum dipakai.

Sebelum produksi: verifikasi bisnis di Midtrans, ganti ke kunci Production + `MIDTRANS_IS_PRODUCTION=true`, pakai domain HTTPS sungguhan.

## 6. Arsitektur singkat

- **Snapshot per peran** — `GET /api/bootstrap` mengembalikan `{db, meta}` berbentuk sama dengan `DB` lama di frontend, tetapi sesuai hak akses (tamu: produk aktif & ulasan tampil; pembeli: miliknya; penjual: tokonya; admin: semua). Setelah setiap perubahan, store memuat ulang snapshot.
- **Server menghitung harga** — checkout (`POST /orders`) menghitung ulang harga, ongkir (`ShippingCalculator`), voucher (`VoucherChecker`), memotong stok secara atomik, dan mengembalikan stok/voucher saat pesanan dibatalkan. Klien hanya mengirim `addressId`, `methodId`, `payment`, `voucher`.
- **Autentikasi** — token Bearer (hash disimpan di `api_tokens`), kedaluwarsa `TOKEN_TTL_DAYS`. Middleware: `auth.token`, `auth.optional`, `role:`, `perm:` (hak akses staf).
- **Format respons** — sukses `{success:true, message, data, meta?}`; gagal `{success:false, message, errors?}`. Validasi 422, 401, 403, 404, 409, dan MongoDB tidak terjangkau → 503.
- **ID** — `_id` berupa ID aplikasi (angka berurutan via `counters` atom, atau slug / `MRS-YYMMDD-NNNN` / `BTN-NNNN`) agar bentuk JSON identik dengan frontend (`id`).
- **Pembayaran** lewat Midtrans Core API (lihat bagian 5b); **ongkir** tetap simulasi (kalkulator internal).

## 7. Endpoint API (prefix `/api`)

**Publik / opsional login**
| Method | Path | Keterangan |
|---|---|---|
| GET | `/health` | Cek koneksi MongoDB |
| POST | `/auth/register`, `/auth/login` | Daftar / masuk (throttle 10/menit) |
| GET | `/bootstrap` | Snapshot data sesuai peran |
| GET | `/products` | Cari/filter/urut/paginasi: `q, animal, category, min_price, max_price, in_stock, promo, rating, sort, page, per_page` |
| GET | `/products/{id}` | Detail produk |
| GET | `/reviews` | Ulasan (filter `product_id`, `rating`, paginasi) |
| GET | `/categories`, `/animals` | Master data |
| POST | `/tickets` | Kirim pesan bantuan |
| POST | `/orders/{id}/payment` | Buat/ambil tagihan Midtrans (`channel` opsional untuk ganti kanal) |
| POST | `/orders/{id}/payment-sync` | Periksa status ke Midtrans |
| POST | `/payments/midtrans/notification` | Webhook Midtrans (tanda tangan diverifikasi) |

**Login (semua peran):** `POST /auth/logout`, `GET /auth/me`, `PATCH /me`, `PATCH /me/password`, `PUT /me/notification-preferences`, `GET /me/notifications`, `POST /me/notifications/read`, `GET /tickets`, `POST /tickets/{id}/messages`, `GET /orders`, `GET /orders/{id}`, `PATCH /orders/{id}/status`, `POST /orders/{id}/pay` (hanya driver simulasi), `POST /orders/{id}/payment-token`, `POST /orders/{id}/payment-sync`.

**Pembeli:** `GET|POST /me/addresses`, `PUT|DELETE /me/addresses/{id}`, `POST /cart/items`, `PATCH|DELETE /cart/items/{productId}`, `PATCH /cart/select`, `POST /cart/merge`, `POST /wishlist/{productId}/toggle`, `POST /orders`, `POST /reviews`.

**Penjual & admin:** `GET /stats/sales?days=30`, `POST|PUT|DELETE /products`, `PATCH /products/{id}/stock`, `POST /category-requests`, `POST /animal-requests`, `PATCH /reviews/{id}/moderation`, `POST /reviews/{id}/replies`, `PUT /shops/{id}`.

**Admin:** `POST|PUT /categories|/animals`, `PATCH /{categories|animals}/{id}/status`, `PATCH /{category|animal}-requests/{id}/review`, `GET|POST /vouchers`, `PUT /vouchers/{id}`, `PUT /settings`, `PUT /shipping-config`, `PATCH /tickets/{id}/status`, `GET /admin/users`, `PATCH /admin/users/{id}/status`, `POST /admin/users/{id}/change-email`, `POST /admin/users/{id}/reset-password`, `PATCH /admin/account-requests/{id}/fee-status`, `GET /admin/logs`, `POST /shops/{shop}/staff`, `PUT|DELETE /staff/{id}`, `POST /shops/{shop}/transfer-ownership`.

Daftar lengkap dan middleware per rute: `backend/routes/api.php`.

## 8. Struktur koleksi MongoDB (database `meurasa_petshop`)

| Koleksi | Isi utama | Indeks |
|---|---|---|
| `users` | name, email (lowercase), phone, password (hash), role, status, staffRole, perms, shopId, notifPrefs, resetPending | unique `email`, `role`, `shopId` |
| `addresses` | userId, label, recipient, street, district, city, postal, primary | `userId` |
| `products` | name, brand, sku, animal, category, price, compareAt, stock, sold, ship{grams,l,w,h}, images, status, shopId, createdAt | `status, animal, category, shopId, sku` |
| `orders` | _id `MRS-YYMMDD-NNNN`, userId, items[{productId,qty,price}], shipping, discount, voucher, payment, status, timeline[], addressId, resi | `userId, createdAt, status, items.productId` |
| `reviews` | productId, userId, orderId, rating, text, aspects, images, status, replies[] | `productId, userId, status` |
| `carts` / `wishlists` | `_id` = userId; `lines[]` / `productIds[]` | — |
| `vouchers` | code, type, value, minSpend, maxDiscount, limit, used, start, end, active | unique `code` |
| `categories`, `animals` | `_id` = slug, name, status (animals: image, blurb) | — |
| `category_requests`, `animal_requests` | permintaan penjual + status/adminNote | — |
| `tickets` | `BTN-NNNN`, subject, status, thread[] | `userId` |
| `notifications` | userId, type, text, read, link | `userId` |
| `account_requests` | biaya layanan ubah email/sandi | — |
| `shops`, `settings` (`_id: site`), `shipping_configs` (`_id: default`) | profil toko, pengaturan, tarif & wilayah | — |
| `api_tokens` | hash token, userId, expiresAt | unique `token`, `userId`, `expiresAt` |
| `audit_logs` | at, actor, action, ref | `at` |
| `counters` | penghitung ID berurutan | — |

## 9. Uji & verifikasi

```bash
cd backend
# Uji memakai database TERPISAH (nama harus berakhiran _test; TestCase menolak database lain)
php artisan test
```
`phpunit.xml` memakai `DB_DATABASE=meurasa_petshop_test`; database uji dikosongkan setiap kali dijalankan — **database aplikasi tidak pernah disentuh**. Cakupan: autentikasi (daftar/masuk/token/validasi), CRUD & filter produk, alur pesanan (stok, voucher, batal), kalkulator ongkir, pengecek voucher.

Checklist manual setelah semua jalan:
1. `GET /api/health` hijau; hentikan `mongod` → API membalas 503 dan frontend menampilkan layar "Tidak dapat memuat data" + tombol *Coba lagi* (tanpa data palsu).
2. Login admin → tambah produk → muncul di katalog tamu; ubah stok; hapus.
3. Daftar pembeli → keranjang → checkout → bayar (simulasi) → penjual ubah status → pembeli beri ulasan → admin moderasi.
4. Dashboard: grafik/laporan hanya berisi pesanan nyata (kosong di database baru).
5. Katalog: cari, filter, urut, "Muat lebih banyak" (semua lewat `GET /products`).
6. Periksa konsol browser dan `backend/storage/logs/laravel.log` tanpa error tak terduga.
7. Uji responsif (mobile/desktop) — tata letak tidak diubah.

## 10. Troubleshooting

| Gejala | Penyebab / solusi |
|---|---|
| `Class "MongoDB\Driver\Manager" not found` | Ekstensi `mongodb` belum aktif untuk PHP yang dipakai `artisan` (`php -m`, cek `php.ini` CLI). |
| API 503 "Database MongoDB tidak dapat dihubungi" | `mongod` tidak berjalan / host-port salah / butuh `DB_USERNAME`,`DB_PASSWORD`,`DB_AUTH_SOURCE`. |
| Frontend: "Tidak dapat terhubung ke server" | Backend belum jalan atau `VITE_API_URL` salah; ubah `.env` frontend lalu restart `npm run dev`. |
| Error CORS di browser | Tambahkan origin frontend ke `CORS_ALLOWED_ORIGINS`, lalu `php artisan config:clear`. |
| 401 di semua permintaan | Token kedaluwarsa/dicabut (mis. setelah ganti sandi di perangkat lain); masuk ulang. |
| `No application encryption key` | Jalankan `php artisan key:generate`. |
| Halaman kosong tanpa produk | Normal untuk database baru: login admin/penjual dan tambahkan produk. |
| `php artisan test` menolak | `DB_DATABASE` pengujian harus berakhiran `_test`. |

## 11. Keamanan

Ganti sandi akun awal di `.env` **sebelum** `db:seed` (atau ubah setelah masuk). Set `APP_DEBUG=false` di produksi dan batasi `CORS_ALLOWED_ORIGINS`. Sandi di-hash (bcrypt); data pengguna lain tidak pernah dikirim ke klien yang tidak berhak.
