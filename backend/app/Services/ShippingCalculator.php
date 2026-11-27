<?php

namespace App\Services;

use App\Support\Clock;
use Carbon\CarbonImmutable;

/**
 * Simulasi ongkir. Port 1:1 dari src/lib/shipping.ts agar tarif di server = tarif yang dilihat pembeli.
 * Murni (tanpa akses database); semua angka tarif berasal dari konfigurasi pengiriman di MongoDB.
 */
class ShippingCalculator
{
    private static function rad(float $d): float
    {
        return ($d * M_PI) / 180;
    }

    /** Pembulatan seperti Math.round di JavaScript (0,5 dibulatkan ke atas). */
    private static function jsRound(float $x): int
    {
        return (int) floor($x + 0.5);
    }

    public function distanceKm(array $cfg, array $district): float
    {
        $R = 6371;
        $dLat = self::rad($district['lat'] - $cfg['store']['lat']);
        $dLng = self::rad($district['lng'] - $cfg['store']['lng']);
        $a = sin($dLat / 2) ** 2 + cos(self::rad($cfg['store']['lat'])) * cos(self::rad($district['lat'])) * sin($dLng / 2) ** 2;

        return 2 * $R * asin(sqrt($a)) * $cfg['roadFactor'];
    }

    /**
     * @param  array<int,array{ship:array{grams:int|float,l:int|float,w:int|float,h:int|float},qty:int}>  $lines
     * @return array{actualKg:float,volumetricKg:float,chargeKg:int,packages:int}
     */
    public function packageWeight(array $cfg, array $lines): array
    {
        $actual = 0.0;
        $vol = 0.0;
        foreach ($lines as $l) {
            $s = $l['ship'];
            $actual += ($s['grams'] * $l['qty']) / 1000;
            $vol += ($s['l'] * $s['w'] * $s['h'] * $l['qty']) / $cfg['volumetricDivisor'];
        }
        $charge = max(1, (int) ceil(max($actual, $vol)));
        $packages = max(1, (int) ceil($charge / $cfg['maxKgPerPackage']));

        return ['actualKg' => $actual, 'volumetricKg' => $vol, 'chargeKg' => $charge, 'packages' => $packages];
    }

    /**
     * @return array{available:bool,reason?:string,price:int,distanceKm:float,actualKg:float,volumetricKg:float,chargeKg:int,packages:int}
     */
    public function quote(array $cfg, ?array $district, array $lines, array $method, ?CarbonImmutable $now = null): array
    {
        $w = $this->packageWeight($cfg, $lines);
        $dist = $district ? $this->distanceKm($cfg, $district) : 0.0;
        $base = ['available' => true, 'price' => 0, 'distanceKm' => $dist] + $w;

        if ($method['id'] === 'ambil') {
            return $base;
        }
        if (! $district) {
            return ['available' => false, 'reason' => 'Alamat belum dipilih.'] + $base;
        }
        if (! in_array($district['zone'], $method['zones'], true)) {
            $reason = $district['zone'] === 'luar'
                ? "{$district['name']} di luar cakupan kurir toko."
                : "Tidak melayani kecamatan {$district['name']}.";

            return ['available' => false, 'reason' => $reason] + $base;
        }
        if ($method['id'] === 'sameday') {
            if (! ($district['sameday'] ?? false)) {
                return ['available' => false, 'reason' => "Same day belum menjangkau {$district['name']}."] + $base;
            }
            if (Clock::wibHour($now) >= $cfg['sameDayCutoff']) {
                return ['available' => false, 'reason' => "Batas pemesanan same day pukul {$cfg['sameDayCutoff']}.00 WIB sudah lewat."] + $base;
            }
        }
        $raw = $method['base']
            + $method['perKm'] * max(0, $dist - $method['freeDistance'])
            + $method['perKg'] * ($w['chargeKg'] - 1)
            + $cfg['extraPackageFee'] * ($w['packages'] - 1);
        $price = (int) min($method['max'], max($method['min'], self::jsRound($raw / 500) * 500));

        return ['price' => $price] + $base;
    }
}
