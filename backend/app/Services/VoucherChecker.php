<?php

namespace App\Services;

use App\Support\Domain;

/**
 * Validasi voucher & hitung diskon. Port 1:1 dari `checkVoucher` di frontend (src/lib/voucher.ts)
 * sehingga hasil di server sama dengan tampilan di checkout. Murni (tanpa akses database).
 */
class VoucherChecker
{
    /**
     * @param  array<string,mixed>|null  $v  dokumen voucher
     * @return array{ok:true,discount:int}|array{ok:false,reason:string}
     */
    public function check(?array $v, int $subtotal, string $today): array
    {
        if (! $v) {
            return ['ok' => false, 'reason' => 'Kode voucher tidak ditemukan.'];
        }
        if (! ($v['active'] ?? false)) {
            return ['ok' => false, 'reason' => 'Voucher sedang tidak aktif.'];
        }
        if ($today < $v['start']) {
            return ['ok' => false, 'reason' => "Voucher baru berlaku mulai {$v['start']}."];
        }
        if ($today > $v['end']) {
            return ['ok' => false, 'reason' => 'Masa berlaku voucher sudah berakhir.'];
        }
        if (isset($v['limit']) && (int) ($v['used'] ?? 0) >= (int) $v['limit']) {
            return ['ok' => false, 'reason' => 'Kuota pemakaian voucher sudah habis.'];
        }
        if ($subtotal < (int) $v['minSpend']) {
            return ['ok' => false, 'reason' => 'Minimal belanja '.Domain::rupiah((int) $v['minSpend']).' untuk voucher ini.'];
        }
        $disc = $v['type'] === 'nominal' ? (int) $v['value'] : (int) floor(($subtotal * (int) $v['value']) / 100);
        if ($v['type'] === 'persen' && ! empty($v['maxDiscount'])) {
            $disc = min($disc, (int) $v['maxDiscount']);
        }

        return ['ok' => true, 'discount' => min($disc, $subtotal)];
    }
}
