<?php

namespace App\Models;

/**
 * Koleksi carts: satu dokumen per pembeli. { _id: userId, lines: [{ productId, qty, selected }] }.
 */
class Cart extends MongoModel
{
    protected $table = 'carts';

    protected $keyType = 'int';

    protected static string $sequence = '';
}
