<?php

namespace Tests\Unit;

use App\Services\ShippingCalculator;
use PHPUnit\Framework\TestCase;

class ShippingCalculatorTest extends TestCase
{
    private function cfg(): array
    {
        return json_decode(file_get_contents(__DIR__.'/../../database/seeders/data/reference/shipping.json'), true);
    }

    private function lines(int $grams = 1000, int $qty = 1): array
    {
        return [['ship' => ['grams' => $grams, 'l' => 20, 'w' => 15, 'h' => 10], 'qty' => $qty]];
    }

    public function test_ambil_di_toko_gratis(): void
    {
        $cfg = $this->cfg();
        $m = collect($cfg['methods'])->firstWhere('id', 'ambil');
        $q = (new ShippingCalculator)->quote($cfg, null, $this->lines(), $m);
        $this->assertTrue($q['available']);
        $this->assertSame(0, $q['price']);
    }

    public function test_tarif_dibulatkan_500_dan_dalam_batas(): void
    {
        $cfg = $this->cfg();
        $m = collect($cfg['methods'])->firstWhere('id', 'meurasa-ba');
        $d = collect($cfg['districts'])->firstWhere('zone', 'banda');
        $q = (new ShippingCalculator)->quote($cfg, $d, $this->lines(), $m);
        $this->assertTrue($q['available']);
        $this->assertSame(0, $q['price'] % 500);
        $this->assertGreaterThanOrEqual($m['min'], $q['price']);
        $this->assertLessThanOrEqual($m['max'], $q['price']);
    }

    public function test_tanpa_alamat_tidak_tersedia(): void
    {
        $cfg = $this->cfg();
        $m = collect($cfg['methods'])->firstWhere('id', 'meurasa-ba');
        $this->assertFalse((new ShippingCalculator)->quote($cfg, null, $this->lines(), $m)['available']);
    }

    public function test_berat_besar_menjadi_banyak_paket(): void
    {
        $cfg = $this->cfg();
        $w = (new ShippingCalculator)->packageWeight($cfg, $this->lines(25000, 2));
        $this->assertSame(50, $w['chargeKg']);
        $this->assertSame(3, $w['packages']);
    }
}
