<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/**
 * Semua waktu disimpan sebagai string ISO-8601 UTC (sama dengan Date.toISOString() di JavaScript),
 * sedangkan tanggal bisnis (nomor pesanan, voucher, laporan) mengikuti zona WIB (UTC+7).
 */
final class Clock
{
    public const WIB_OFFSET_HOURS = 7;

    public static function now(): CarbonImmutable
    {
        return CarbonImmutable::now('UTC');
    }

    /** ISO-8601 UTC dengan milidetik, mis. 2026-11-07T06:51:00.000Z */
    public static function iso(?CarbonImmutable $t = null): string
    {
        return ($t ?? self::now())->utc()->format('Y-m-d\TH:i:s.v\Z');
    }

    public static function wib(?CarbonImmutable $t = null): CarbonImmutable
    {
        return ($t ?? self::now())->utc()->addHours(self::WIB_OFFSET_HOURS);
    }

    /** Tanggal WIB (YYYY-MM-DD). */
    public static function today(): string
    {
        return self::wib()->format('Y-m-d');
    }

    /** Tanggal UTC (YYYY-MM-DD) — dipakai voucher, sama dengan `today.toISOString().slice(0,10)` di frontend. */
    public static function todayUtc(): string
    {
        return self::now()->format('Y-m-d');
    }

    public static function wibHour(?CarbonImmutable $t = null): int
    {
        return (int) self::wib($t)->format('G');
    }
}
