<?php

namespace App\Models;

/**
 * Koleksi categories: kategori produk. { id: slug, name, status }.
 */
class Category extends MongoModel
{
    protected $table = 'categories';

    protected $keyType = 'string';

    protected static string $sequence = '';
}
