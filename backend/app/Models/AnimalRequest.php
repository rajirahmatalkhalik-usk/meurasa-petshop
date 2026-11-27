<?php

namespace App\Models;

/**
 * Koleksi animal_requests: permintaan jenis hewan baru dari penjual.
 */
class AnimalRequest extends MongoModel
{
    protected $table = 'animal_requests';

    protected $keyType = 'int';

    protected static string $sequence = 'animal_requests';
}
