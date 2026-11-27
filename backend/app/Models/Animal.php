<?php

namespace App\Models;

/**
 * Koleksi animals: jenis hewan. { id: slug, name, image, blurb, status }.
 */
class Animal extends MongoModel
{
    protected $table = 'animals';

    protected $keyType = 'string';

    protected static string $sequence = '';
}
