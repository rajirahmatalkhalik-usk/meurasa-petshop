<div align="center">

<img src="frontend/public/brand/logo-horizontal.png" alt="Meurasa Pet Shop" height="96">

# Meurasa Pet Shop

Aplikasi web toko perlengkapan hewan kecil: katalog, keranjang, checkout, pembayaran online, ulasan, dan dashboard penjual/admin.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-%E2%89%A58.2-777BB4?logo=php&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-6%20%7C%207%20%7C%208-47A248?logo=mongodb&logoColor=white)
![Midtrans](https://img.shields.io/badge/Payment-Midtrans-002855)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

---

## Daftar Isi

- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Struktur Proyek](#struktur-proyek)
- [Mulai Cepat](#mulai-cepat)
- [Instalasi Lengkap](#instalasi-lengkap)
- [Konfigurasi Pembayaran (Midtrans)](#konfigurasi-pembayaran-midtrans)
- [Arsitektur](#arsitektur)
- [Referensi API](#referensi-api)
- [Struktur Koleksi MongoDB](#struktur-koleksi-mongodb)
- [Pengujian](#pengujian)
- [Troubleshooting](#troubleshooting)
- [Keamanan](#keamanan)
- [Lisensi](#lisensi)

---

## Fitur

**Pembeli**
- Katalog produk dengan pencarian, filter (jenis hewan, kategori, harga, stok, promo, rating), pengurutan, dan paginasi
- Keranjang & wishlist (keranjang tamu otomatis digabung ke akun saat login)
- Buku alamat, checkout dengan ongkir dan voucher yang dihitung di server
- Pembayaran online via Midtrans (Virtual Account, QRIS, Alfamart/Indomaret) atau COD
- Lacak pesanan, ulasan produk dengan foto & penilaian aspek, notifikasi, tiket bantuan

**Penjual**
- Kelola produk, stok, dan profil toko
- Kelola pesanan & ubah status, balas dan moderasi ulasan
- Laporan & grafik penjualan
- Ajukan kategori / jenis hewan baru ke admin
- Manajemen staf dengan hak akses per fitur

**Admin**
- Kelola pengguna, penjual, kategori, jenis hewan, voucher, tarif & wilayah ongkir
- Tinjau permintaan penjual, kotak masuk bantuan, pengaturan situs
- Log audit seluruh aktivitas penting

---

## Teknologi

| Lapisan | Teknologi |
|---|---|
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS 4, Recharts, lucide-react |
| Backend | Laravel 12 (REST API), `mongodb/laravel-mongodb` |
| Database | MongoDB Community Server (tanpa MySQL/SQLite, tanpa migrasi SQL) |
| Pembayaran | Midtrans Core API (+ Snap untuk BSI & SeaBank) |
| Pengujian | PHPUnit (feature & unit test) |

---

## Struktur Proyek

```
Meurasa_petShop/
├── backend/                 Laravel 12 — REST API (port 8000)
│   ├── app/
│   │   ├── Http/Controllers/Api/   Controller per resource
│   │   ├── Http/Middleware/        auth.token, auth.optional, role:, perm:
│   │   ├── Models/                 Model MongoDB
│   │   └── Services/               Order, Payment, Shipping, Voucher, Snapshot, dll.
│   ├── database/seeders/           Data referensi & akun awal
│   ├── routes/api.php              Seluruh rute API
│   └── tests/                      Feature & Unit test
└── frontend/                React 18 + Vite — UI (port 5173)
    ├── public/                     Logo & gambar statis
    └── src/
        ├── pages/                  shop, checkout, orders, account, dashboard, ...
        ├── store/                  State global + actions
        ├── lib/                    Klien API & utilitas
        └── types/                  Tipe TypeScript
```

---

## Mulai Cepat

> Prasyarat: PHP ≥ 8.2 + ekstensi `mongodb`, Composer 2, Node.js ≥ 18, dan MongoDB berjalan di `127.0.0.1:27017`. Lihat [Instalasi Lengkap](#instalasi-lengkap) bila belum terpasang.

```bash
git clone https://github.com/rajirahmatalkhalik-usk/Meurasa_petShop.git
cd Meurasa_petShop

# Backend
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan db:seed              # data referensi + akun admin & penjual awal
php artisan serve                # http://127.0.0.1:8000

# Frontend (terminal baru)
cd frontend
npm install
cp .env.example .env
npm run dev                      # http://127.0.0.1:5173
```

Untuk mencoba tanpa kunci Midtrans, set `PAYMENT_DRIVER=simulation` di `backend/.env`.

**Akun awal** (dari `backend/.env`, ganti sebelum dipakai serius):

| Peran | Email | Sandi |
|---|---|---|
| Admin | `admin@meurasa.id` | `admin12345` |
| Penjual | `penjual@meurasa.id` | `penjual12345` |

---

## Instalasi Lengkap

### 1. Kebutuhan

| Komponen | Versi |
|---|---|
| PHP | ≥ 8.2 dengan ekstensi `mongodb` (≥ 1.21), `mbstring`, `openssl`, `json`, `curl`, `fileinfo` |
| Composer | 2.x |
| MongoDB Community Server | 6.0 / 7.0 / 8.0 (lokal, port 27017) |
| Node.js | ≥ 18 (disarankan 20/22) dan npm |

### 2. PHP, Composer, dan ekstensi MongoDB

<details>
<summary><b>Windows</b></summary>

Pasang PHP (mis. via XAMPP atau zip dari php.net), lalu unduh `php_mongodb.dll` yang cocok dengan versi PHP/TS/arsitektur dari <https://pecl.php.net/package/mongodb>. Taruh di folder `ext/` dan tambahkan `extension=mongodb` ke `php.ini`. Pasang Composer dari <https://getcomposer.org>.
</details>

<details>
<summary><b>Ubuntu / Debian</b></summary>

```bash
sudo apt install php php-cli php-mbstring php-xml php-curl php-dev php-pear composer
sudo pecl install mongodb
echo "extension=mongodb.so" | sudo tee /etc/php/$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')/mods-available/mongodb.ini
sudo phpenmod mongodb
```
</details>

<details>
<summary><b>macOS (Homebrew)</b></summary>

```bash
brew install php composer
pecl install mongodb
```
</details>

Verifikasi: `php -m | grep mongodb` harus menampilkan `mongodb`.

### 3. MongoDB lokal

1. Unduh **MongoDB Community Server** dari <https://www.mongodb.com/try/download/community> dan pasang (Windows: centang *Install as a Service*).
2. Pastikan berjalan di `127.0.0.1:27017`:
   - Windows: service `MongoDB` berstatus *Running*
   - Linux: `sudo systemctl enable --now mongod`
   - macOS: `brew services start mongodb-community`
3. Cek: `mongosh --eval "db.runCommand({ ping: 1 })"` → `{ ok: 1 }`

Database `meurasa_petshop` dibuat otomatis saat data pertama ditulis. Tidak ada migrasi: koleksi dan indeks dibuat oleh seeder.

### 4. Backend (Laravel)

```bash
cd backend
composer install
cp .env.example .env          # Windows: copy .env.example .env
php artisan key:generate
```

Variabel penting di `backend/.env`:

```env
DB_CONNECTION=mongodb
DB_HOST=127.0.0.1
DB_PORT=27017
DB_DATABASE=meurasa_petshop
# Bila MongoDB memakai autentikasi:
# DB_USERNAME=...  DB_PASSWORD=...  DB_AUTH_SOURCE=admin
# Atau satu URI (mis. Atlas):  DB_URI=mongodb://user:pass@host:27017/?authSource=admin

CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
SEED_ADMIN_EMAIL=admin@meurasa.id      # akun awal, GANTI sandinya
SEED_ADMIN_PASSWORD=admin12345
SEED_OWNER_EMAIL=penjual@meurasa.id
SEED_OWNER_PASSWORD=penjual12345
STAFF_INITIAL_PASSWORD=GantiSandi123   # sandi awal staf baru
TOKEN_TTL_DAYS=14
```

Isi database:

```bash
php artisan db:seed
```

Seeder **hanya** mengisi data referensi (kategori, jenis hewan, tarif & wilayah ongkir, pengaturan situs, profil toko) dan dua akun awal (admin & pemilik toko). Tidak ada produk, pesanan, atau ulasan contoh; data operasional dibuat lewat aplikasi. Seeder idempoten (aman diulang, tidak menimpa data). Profil toko awal memakai variabel `SHOP_*` di `.env` bila diisi dan bisa dilengkapi lewat dashboard penjual.

Jalankan server:

```bash
php artisan serve        # http://127.0.0.1:8000
```

Cek: `curl http://127.0.0.1:8000/api/health` → `success: true` bila MongoDB terhubung, atau 503 dengan pesan jelas bila tidak.

### 5. Frontend

```bash
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://127.0.0.1:8000/api
npm run dev              # http://127.0.0.1:5173
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | `tsc --noEmit` lalu `vite build` ke `dist/` |
| `npm run typecheck` | Cek tipe saja |
| `npm run preview` | Pratinjau hasil build |

Tidak ada data operasional di `localStorage`, hanya token sesi (`meurasa-token`). Keranjang/wishlist tamu hidup di memori dan digabung ke akun saat login.

---

## Konfigurasi Pembayaran (Midtrans)

Pembeli memilih kanal di checkout; nomor VA / kode bayar tampil langsung di halaman web (tanpa popup Snap). Batas bayar **24 jam** (`PAYMENT_EXPIRY_HOURS`). **COD** tidak melewati Midtrans.

| Kanal | Cara | Catatan |
|---|---|---|
| BCA, BNI, BRI, CIMB Niaga (VA) | Core API `bank_transfer` | Nomor VA tampil di web |
| Permata (VA) | Core API `permata` | Nomor VA tampil di web |
| QRIS | Core API `qris` (acquirer GoPay) | Kode QR tampil di web; aktifkan QRIS di dashboard Midtrans |
| Alfamart, Indomaret | Core API `cstore` | Kode bayar tampil di web |
| BSI, SeaBank (VA) | Snap, terbatas satu kanal | Hanya tersedia lewat Snap; pembeli diarahkan ke halaman Midtrans. Sembunyikan dengan `MIDTRANS_SNAP_CHANNELS=false` |

`PAYMENT_DRIVER=simulation` khusus pengembangan tanpa kunci (tidak ada uang berpindah).

**Langkah penyiapan:**

1. Buat akun Midtrans mode **Sandbox**, aktifkan kanal di dashboard, ambil kunci di *Settings → Access Keys*.
2. Beri Server Key izin: **Core API = Write**, **Expire/Cancel = Write**, Refund = None, **Snap Checkout = Write** hanya bila BSI/SeaBank dipakai.
3. Isi `backend/.env` (Server Key **rahasia**, jangan di-commit):
   ```env
   PAYMENT_DRIVER=midtrans
   MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx
   MIDTRANS_IS_PRODUCTION=false
   MIDTRANS_SNAP_CHANNELS=true
   FRONTEND_URL=http://localhost:5173   # tujuan kembali setelah bayar di halaman Snap
   PAYMENT_EXPIRY_HOURS=24
   ```
   lalu `php artisan config:clear`.
4. Webhook butuh alamat publik. Untuk lokal gunakan `ngrok http 8000` atau `cloudflared tunnel --url http://127.0.0.1:8000`, lalu isi *Notification URL* di dashboard Midtrans:
   ```
   https://<alamat-tunnel>/api/payments/midtrans/notification
   ```
5. Jalankan penjadwal agar pesanan tak dibayar dibatalkan otomatis (stok & voucher dikembalikan):
   ```bash
   php artisan schedule:work            # pengembangan
   # produksi (cron): * * * * * php artisan schedule:run
   php artisan orders:expire-unpaid     # manual
   ```
6. Uji dengan *Payment Simulator* Midtrans.

**Perilaku keamanan pembayaran:** status lunas hanya dari webhook/Status API, nominal selalu dari database, tanda tangan SHA-512 diverifikasi, dan notifikasi ganda idempoten. Saat pembeli mengganti kanal, server mengecek tagihan lama ke Midtrans dulu, lalu membatalkannya dan memakai `order_id` baru (`ORDER`, `ORDER-2`, …). Bila pembuatan tagihan baru gagal, tagihan lama tetap berlaku. Key sandbox (`SB-…`) dengan `MIDTRANS_IS_PRODUCTION=true` (atau sebaliknya) ditolak dengan pesan jelas.

> [!NOTE]
> Pengujian otomatis memakai `Http::fake`, jadi integrasi belum diuji ke server Midtrans sungguhan. Uji di Sandbox sebelum dipakai. Sebelum produksi: verifikasi bisnis di Midtrans, ganti ke kunci Production + `MIDTRANS_IS_PRODUCTION=true`, dan gunakan domain HTTPS.

---

## Arsitektur

```
┌──────────────┐   REST + Bearer token   ┌──────────────┐        ┌──────────┐
│   Frontend   │ ──────────────────────▶ │   Laravel    │ ─────▶ │ MongoDB  │
│ React + Vite │ ◀────────────────────── │   REST API   │        └──────────┘
└──────────────┘     JSON {success,…}    └──────┬───────┘
                                                │ Core API / Snap + webhook
                                                ▼
                                          ┌──────────┐
                                          │ Midtrans │
                                          └──────────┘
```

- **Snapshot per peran**: `GET /api/bootstrap` mengembalikan `{db, meta}` sesuai hak akses (tamu: produk aktif & ulasan tampil; pembeli: datanya sendiri; penjual: tokonya; admin: semua). Setelah setiap perubahan, store memuat ulang snapshot.
- **Harga dihitung server**: `POST /orders` menghitung ulang harga, ongkir (`ShippingCalculator`), dan voucher (`VoucherChecker`), memotong stok secara atomik, serta mengembalikan stok/voucher saat pesanan dibatalkan. Klien hanya mengirim `addressId`, `methodId`, `payment`, `voucher`.
- **Autentikasi**: token Bearer (hanya hash yang disimpan di `api_tokens`), kedaluwarsa sesuai `TOKEN_TTL_DAYS`. Middleware: `auth.token`, `auth.optional`, `role:`, `perm:` (hak akses staf).
- **Format respons**: sukses `{success: true, message, data, meta?}`; gagal `{success: false, message, errors?}`. Kode: 401, 403, 404, 409, 422, dan 503 bila MongoDB tidak terjangkau.
- **ID**: `_id` berupa ID aplikasi (angka berurutan lewat koleksi `counters`, slug, `MRS-YYMMDD-NNNN`, atau `BTN-NNNN`).
- **Ongkir** memakai kalkulator internal (simulasi tarif & wilayah), bukan API kurir.

---

## Referensi API

Semua rute ber-prefix `/api`. Daftar lengkap beserta middleware: [`backend/routes/api.php`](backend/routes/api.php).

<details>
<summary><b>Publik / login opsional</b></summary>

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
</details>

<details>
<summary><b>Login (semua peran)</b></summary>

`POST /auth/logout`, `GET /auth/me`, `PATCH /me`, `PATCH /me/password`, `PUT /me/notification-preferences`, `GET /me/notifications`, `POST /me/notifications/read`, `GET /tickets`, `POST /tickets/{id}/messages`, `GET /orders`, `GET /orders/{id}`, `PATCH /orders/{id}/status`, `POST /orders/{id}/pay` (khusus driver simulasi), `POST /orders/{id}/payment-token`, `POST /orders/{id}/payment-sync`
</details>

<details>
<summary><b>Pembeli</b></summary>

`GET|POST /me/addresses`, `PUT|DELETE /me/addresses/{id}`, `POST /cart/items`, `PATCH|DELETE /cart/items/{productId}`, `PATCH /cart/select`, `POST /cart/merge`, `POST /wishlist/{productId}/toggle`, `POST /orders`, `POST /reviews`
</details>

<details>
<summary><b>Penjual & admin</b></summary>

`GET /stats/sales?days=30`, `POST|PUT|DELETE /products`, `PATCH /products/{id}/stock`, `POST /category-requests`, `POST /animal-requests`, `PATCH /reviews/{id}/moderation`, `POST /reviews/{id}/replies`, `PUT /shops/{id}`
</details>

<details>
<summary><b>Admin</b></summary>

`POST|PUT /categories|/animals`, `PATCH /{categories|animals}/{id}/status`, `PATCH /{category|animal}-requests/{id}/review`, `GET|POST /vouchers`, `PUT /vouchers/{id}`, `PUT /settings`, `PUT /shipping-config`, `PATCH /tickets/{id}/status`, `GET /admin/users`, `PATCH /admin/users/{id}/status`, `POST /admin/users/{id}/change-email`, `POST /admin/users/{id}/reset-password`, `PATCH /admin/account-requests/{id}/fee-status`, `GET /admin/logs`, `POST /shops/{shop}/staff`, `PUT|DELETE /staff/{id}`, `POST /shops/{shop}/transfer-ownership`
</details>

---

## Struktur Koleksi MongoDB

<details>
<summary>Database <code>meurasa_petshop</code></summary>

| Koleksi | Isi utama | Indeks |
|---|---|---|
| `users` | name, email (lowercase), phone, password (hash), role, status, staffRole, perms, shopId, notifPrefs, resetPending | unique `email`, `role`, `shopId` |
| `addresses` | userId, label, recipient, street, district, city, postal, primary | `userId` |
| `products` | name, brand, sku, animal, category, price, compareAt, stock, sold, ship{grams,l,w,h}, images, status, shopId, createdAt | `status, animal, category, shopId, sku` |
| `orders` | `_id` `MRS-YYMMDD-NNNN`, userId, items[{productId,qty,price}], shipping, discount, voucher, payment, status, timeline[], addressId, resi | `userId, createdAt, status, items.productId` |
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
</details>

---

## Pengujian

```bash
cd backend
php artisan test
```

Pengujian memakai database **terpisah** `meurasa_petshop_test` (diatur di `phpunit.xml`). Nama database uji wajib berakhiran `_test`; `TestCase` menolak database lain, jadi database aplikasi tidak pernah tersentuh. Database uji dikosongkan setiap kali dijalankan.

Cakupan: autentikasi (daftar/masuk/token/validasi), CRUD & filter produk, alur pesanan (stok, voucher, pembatalan), pembayaran, gambar jenis hewan, kalkulator ongkir, dan pengecek voucher.

<details>
<summary><b>Checklist uji manual</b></summary>

1. `GET /api/health` sukses; hentikan `mongod` → API membalas 503 dan frontend menampilkan layar "Tidak dapat memuat data" dengan tombol *Coba lagi*.
2. Login admin → tambah produk → muncul di katalog tamu → ubah stok → hapus.
3. Daftar pembeli → keranjang → checkout → bayar → penjual ubah status → pembeli beri ulasan → admin moderasi.
4. Dashboard: grafik/laporan hanya berisi pesanan nyata (kosong di database baru).
5. Katalog: cari, filter, urut, "Muat lebih banyak".
6. Konsol browser dan `backend/storage/logs/laravel.log` bebas error tak terduga.
7. Tampilan responsif di mobile & desktop.
</details>

---

## Troubleshooting

| Gejala | Penyebab / solusi |
|---|---|
| `Class "MongoDB\Driver\Manager" not found` | Ekstensi `mongodb` belum aktif untuk PHP yang dipakai `artisan` (cek `php -m` dan `php.ini` CLI). |
| API 503 "Database MongoDB tidak dapat dihubungi" | `mongod` tidak berjalan, host/port salah, atau butuh `DB_USERNAME`, `DB_PASSWORD`, `DB_AUTH_SOURCE`. |
| Frontend: "Tidak dapat terhubung ke server" | Backend belum jalan atau `VITE_API_URL` salah; ubah `frontend/.env` lalu restart `npm run dev`. |
| Error CORS di browser | Tambahkan origin frontend ke `CORS_ALLOWED_ORIGINS`, lalu `php artisan config:clear`. |
| 401 di semua permintaan | Token kedaluwarsa/dicabut (mis. setelah ganti sandi); masuk ulang. |
| `No application encryption key` | Jalankan `php artisan key:generate`. |
| Katalog kosong | Normal untuk database baru: login sebagai admin/penjual lalu tambahkan produk. |
| `php artisan test` menolak berjalan | `DB_DATABASE` pengujian harus berakhiran `_test`. |
| Midtrans `402` saat membuat tagihan | Kanal pembayaran belum diaktifkan di dashboard Midtrans. |
| Midtrans `403 Access denied` (BSI/SeaBank) | Server Key belum punya izin *Snap Checkout = Write*. |

---

## Keamanan

- Ganti sandi akun awal di `.env` **sebelum** `php artisan db:seed`, atau ubah setelah masuk.
- Jangan commit `backend/.env`, `frontend/.env`, atau Server Key Midtrans.
- Di produksi: `APP_DEBUG=false`, batasi `CORS_ALLOWED_ORIGINS`, dan gunakan HTTPS.
- Sandi di-hash dengan bcrypt; data pengguna lain tidak pernah dikirim ke klien yang tidak berhak.

---

## Lisensi

Dirilis di bawah [Lisensi MIT](LICENSE). Siapa pun bebas memakai, mempelajari, mengubah, dan menjadikan proyek ini referensi, dengan tetap mencantumkan pemberitahuan hak cipta dan lisensi.
