<?php

namespace App\Models;

/**
 * Koleksi shops: profil toko.
 */
class Shop extends MongoModel
{
    protected $table = 'shops';

    protected $keyType = 'int';

    protected static string $sequence = 'shops';
}
