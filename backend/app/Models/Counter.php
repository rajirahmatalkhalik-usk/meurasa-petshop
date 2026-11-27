<?php

namespace App\Models;

/**
 * Penghitung ID berurutan (lihat App\Support\Sequence). Dokumen: { _id: <nama koleksi>, seq: <angka> }.
 */
class Counter extends MongoModel
{
    protected $table = 'counters';

    protected $keyType = 'string';

    protected static string $sequence = '';
}
