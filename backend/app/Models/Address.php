<?php

namespace App\Models;

/**
 * Koleksi addresses: alamat pengiriman milik pembeli. { id, userId, label, recipient, phone, street, district, city, postal, primary }.
 */
class Address extends MongoModel
{
    protected $table = 'addresses';

    protected $keyType = 'int';

    protected static string $sequence = 'addresses';
}
