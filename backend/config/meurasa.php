<?php

return [

    /*
     | Masa berlaku token login (hari). Token disimpan sebagai hash SHA-256 di koleksi `api_tokens`.
     */
    'token_ttl_days' => (int) env('TOKEN_TTL_DAYS', 14),

    /*
     | Alamat frontend (tanpa garis miring di akhir). Dipakai sebagai tujuan kembali setelah pembeli
     | menyelesaikan pembayaran di halaman Snap Midtrans (BSI/SeaBank).
     */
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),

    /*
     | Kata sandi awal untuk anggota staf yang dibuat admin. Akun otomatis diberi tanda `resetPending`
     | sehingga staf diminta menggantinya dari Pengaturan Akun.
     */
    'staff_initial_password' => env('STAFF_INITIAL_PASSWORD', 'GantiSandi123'),

    /*
     | Akun awal untuk database kosong (dipakai ReferenceDataSeeder). WAJIB diganti di .env.
     */
    'seed' => [
        'admin' => [
            'name' => env('SEED_ADMIN_NAME', 'Admin Meurasa'),
            'email' => env('SEED_ADMIN_EMAIL', 'admin@meurasa.id'),
            'phone' => env('SEED_ADMIN_PHONE', '0811-0000-0001'),
            'password' => env('SEED_ADMIN_PASSWORD', 'admin12345'),
        ],
        'owner' => [
            'name' => env('SEED_OWNER_NAME', 'Pemilik Toko'),
            'email' => env('SEED_OWNER_EMAIL', 'penjual@meurasa.id'),
            'phone' => env('SEED_OWNER_PHONE', '0852-0000-0002'),
            'password' => env('SEED_OWNER_PASSWORD', 'penjual12345'),
        ],
    ],

    /*
     | Profil toko awal, hanya dipakai saat database masih kosong (lalu diedit lewat dashboard penjual).
     | Kontak sengaja kosong (tanpa data contoh); isi lewat .env atau dashboard.
     */
    'shop' => [
        'name' => env('SHOP_NAME', 'Meurasa Pet Shop'),
        'description' => env('SHOP_DESCRIPTION', 'Toko perlengkapan hewan kecil di Banda Aceh. Melayani kucing, burung, ikan hias, kelinci, hamster, dan marmut.'),
        'address' => env('SHOP_ADDRESS', ''),
        'phone' => env('SHOP_PHONE', ''),
        'wa' => env('SHOP_WA', ''),
        'email' => env('SHOP_EMAIL', ''),
        'hours' => env('SHOP_HOURS', ''),
        'instagram' => '',
        'tiktok' => '',
        'facebook' => '',
    ],

    /*
     | Pengaturan website awal.
     */
    'settings' => [
        'maintenance' => false,
        'freeShipMin' => 250000,
        'banner' => 'Gratis ongkir Kurir Meurasa se-Banda Aceh untuk belanja di atas Rp250.000',
        'serviceFee' => ['email' => 10000, 'password' => 10000],
    ],

    /*
     | Pembayaran. driver: "midtrans" (pembayaran sungguhan lewat Midtrans) atau "simulation"
     | (tombol simulasi untuk pengembangan/tes; tidak ada uang berpindah).
     | Server Key bersifat RAHASIA: hanya di backend/.env.
     |
     | Kanal pembayaran (tampilan pembayaran dibuat sendiri oleh frontend):
     |   mode "core"  = Midtrans Core API (POST /v2/charge) — nomor VA / kode bayar dikembalikan ke aplikasi.
     |   mode "snap"  = hanya BSI & SeaBank: dokumentasi Midtrans hanya menyediakannya lewat Snap, sehingga
     |                  pembeli diarahkan ke halaman Snap yang DIBATASI pada satu kanal itu (redirect_url).
     |                  Butuh izin "Snap Checkout: Write" pada Server Key. Matikan dengan MIDTRANS_SNAP_CHANNELS=false.
     |   "cod"        = bayar di tempat; tidak melewati Midtrans.
     */
    'payment' => [
        'driver' => env('PAYMENT_DRIVER', 'midtrans'),
        'expiry_hours' => (int) env('PAYMENT_EXPIRY_HOURS', 24),
        'snap_channels' => filter_var(env('MIDTRANS_SNAP_CHANNELS', true), FILTER_VALIDATE_BOOL),
        'midtrans' => [
            'server_key' => env('MIDTRANS_SERVER_KEY'),
            'client_key' => env('MIDTRANS_CLIENT_KEY'),
            'is_production' => filter_var(env('MIDTRANS_IS_PRODUCTION', false), FILTER_VALIDATE_BOOL),
        ],
        'channels' => [
            'bca' => ['label' => 'Virtual Account BCA', 'short' => 'BCA', 'group' => 'va', 'mode' => 'core', 'type' => 'bank_transfer', 'bank' => 'bca'],
            'bni' => ['label' => 'Virtual Account BNI', 'short' => 'BNI', 'group' => 'va', 'mode' => 'core', 'type' => 'bank_transfer', 'bank' => 'bni'],
            'bri' => ['label' => 'Virtual Account BRI', 'short' => 'BRI', 'group' => 'va', 'mode' => 'core', 'type' => 'bank_transfer', 'bank' => 'bri'],
            'cimb' => ['label' => 'Virtual Account CIMB Niaga', 'short' => 'CIMB', 'group' => 'va', 'mode' => 'core', 'type' => 'bank_transfer', 'bank' => 'cimb'],
            'permata' => ['label' => 'Virtual Account Permata', 'short' => 'Permata', 'group' => 'va', 'mode' => 'core', 'type' => 'permata'],
            'bsi' => ['label' => 'Virtual Account BSI', 'short' => 'BSI', 'group' => 'va', 'mode' => 'snap', 'snap' => 'bsi_va'],
            'seabank' => ['label' => 'Virtual Account SeaBank', 'short' => 'SeaBank', 'group' => 'va', 'mode' => 'snap', 'snap' => 'seabank_va'],
            'qris' => ['label' => 'QRIS', 'short' => 'QRIS', 'group' => 'qr', 'mode' => 'core', 'type' => 'qris', 'acquirer' => 'gopay'],
            'alfamart' => ['label' => 'Alfamart', 'short' => 'Alfamart', 'group' => 'store', 'mode' => 'core', 'type' => 'cstore', 'store' => 'alfamart'],
            'indomaret' => ['label' => 'Indomaret', 'short' => 'Indomaret', 'group' => 'store', 'mode' => 'core', 'type' => 'cstore', 'store' => 'indomaret'],
        ],
        'cod_label' => 'Bayar di Tempat (COD)',
    ],

    'ticket_categories' => ['Pertanyaan', 'Keluhan', 'Saran', 'Kendala pesanan', 'Pembayaran', 'Pengiriman', 'Lainnya'],

    'perms' => ['produk', 'pesanan', 'ulasan', 'laporan', 'toko'],

    'staff_roles' => ['pemilik', 'sekretaris', 'admin_toko', 'staf_gudang'],

];
