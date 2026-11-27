<?php

namespace App\Models;

/**
 * Koleksi vouchers. { id, code, type, value, minSpend, maxDiscount?, start, end, active, limit?, used, desc }.
 */
class Voucher extends MongoModel
{
    protected $table = 'vouchers';

    protected $keyType = 'int';

    protected static string $sequence = 'vouchers';
}
