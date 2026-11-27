<?php

namespace App\Models;

/**
 * Koleksi category_requests: permintaan kategori baru dari penjual.
 */
class CatRequest extends MongoModel
{
    protected $table = 'category_requests';

    protected $keyType = 'int';

    protected static string $sequence = 'category_requests';
}
