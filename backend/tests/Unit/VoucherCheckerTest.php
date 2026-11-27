<?php

namespace Tests\Unit;

use App\Services\VoucherChecker;
use PHPUnit\Framework\TestCase;

class VoucherCheckerTest extends TestCase
{
    private function v(array $o = []): array
    {
        return $o + ['code' => 'HEMAT', 'type' => 'persen', 'value' => 10, 'minSpend' => 100000, 'maxDiscount' => 20000,
            'start' => '2026-01-01', 'end' => '2026-12-31', 'active' => true, 'used' => 0, 'desc' => ''];
    }

    public function test_persen_dibatasi_maks_diskon(): void
    {
        $r = (new VoucherChecker)->check($this->v(), 500000, '2026-06-01');
        $this->assertTrue($r['ok']);
        $this->assertSame(20000, $r['discount']);
    }

    public function test_nominal_tidak_melebihi_subtotal(): void
    {
        $r = (new VoucherChecker)->check($this->v(['type' => 'nominal', 'value' => 999999, 'minSpend' => 0]), 50000, '2026-06-01');
        $this->assertSame(50000, $r['discount']);
    }

    public function test_penolakan(): void
    {
        $c = new VoucherChecker;
        $this->assertFalse($c->check(null, 1, '2026-06-01')['ok']);
        $this->assertFalse($c->check($this->v(['active' => false]), 500000, '2026-06-01')['ok']);
        $this->assertFalse($c->check($this->v(), 500000, '2027-01-01')['ok']);
        $this->assertFalse($c->check($this->v(), 500000, '2025-12-31')['ok']);
        $this->assertFalse($c->check($this->v(['limit' => 5, 'used' => 5]), 500000, '2026-06-01')['ok']);
        $this->assertFalse($c->check($this->v(), 99999, '2026-06-01')['ok']);
    }
}
