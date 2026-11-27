<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Batalkan pesanan yang tidak dibayar dalam batas waktu (stok & voucher dikembalikan). Jalankan `php artisan schedule:work`.
Schedule::command('orders:expire-unpaid')->everyTenMinutes()->withoutOverlapping();
