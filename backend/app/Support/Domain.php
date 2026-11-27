<?php

namespace App\Support;

/** Konstanta domain yang sama dengan frontend (src/constants). */
final class Domain
{
    public const ORDER_STATUS_LABEL = [
        'menunggu_pembayaran' => 'Menunggu Pembayaran',
        'diproses' => 'Diproses',
        'dikemas' => 'Dikemas',
        'dikirim' => 'Dikirim',
        'selesai' => 'Selesai',
        'dibatalkan' => 'Dibatalkan',
    ];

    /** Urutan normal status pesanan. */
    public const ORDER_FLOW = ['menunggu_pembayaran', 'diproses', 'dikemas', 'dikirim', 'selesai'];

    public const REVIEW_STATUS_LABEL = [
        'menunggu' => 'Menunggu moderasi',
        'tampil' => 'Dipublikasikan',
        'ditinjau' => 'Ditandai untuk ditinjau',
        'disembunyikan' => 'Ditolak / disembunyikan',
    ];

    public const NOTIF_DEFAULT_PREFS = [
        'pesanan' => true, 'pembayaran' => true, 'pengiriman' => true, 'promo' => false, 'ulasan' => true, 'admin' => true,
    ];

    public const NOTIF_KEYS = ['pesanan', 'pembayaran', 'pengiriman', 'promo', 'ulasan', 'admin'];

    public const ALL_PERMS = ['produk', 'pesanan', 'ulasan', 'laporan', 'toko'];

    /** Sama dengan `slugify` di frontend (src/lib/text.ts). */
    public static function slugify(string $s): string
    {
        $s = mb_strtolower($s);
        $s = \Normalizer::isNormalized($s) ? $s : (\Normalizer::normalize($s, \Normalizer::FORM_KD) ?: $s);
        $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';

        return trim($s, '-');
    }

    public static function rupiah(int|float $n): string
    {
        return 'Rp'.number_format($n, 0, ',', '.');
    }

    public static function maskEmail(string $email): string
    {
        [$u, $d] = array_pad(explode('@', $email, 2), 2, '');

        return mb_substr($u, 0, 2).'***@'.$d;
    }
}
