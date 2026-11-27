<?php

namespace App\Models;

use App\Exceptions\ApiException;

/**
 * Koleksi settings: satu dokumen { _id: 'site', maintenance, freeShipMin, banner, serviceFee{email,password} }.
 */
class Setting extends MongoModel
{
    protected $table = 'settings';

    protected $keyType = 'string';

    protected static string $sequence = '';

    public static function site(): static
    {
        return static::query()->find('site') ?? throw new ApiException(
            'Data referensi belum tersedia. Jalankan "php artisan db:seed" pada backend.', 503);
    }
}
