<?php

namespace App\Models;

/**
 * Koleksi wishlists: satu dokumen per pembeli. { _id: userId, productIds: [] }.
 */
class Wishlist extends MongoModel
{
    protected $table = 'wishlists';

    protected $keyType = 'int';

    protected static string $sequence = '';
}
