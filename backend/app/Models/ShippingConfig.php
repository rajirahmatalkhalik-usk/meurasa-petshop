<?php

namespace App\Models;

use App\Exceptions\ApiException;

/**
 * Koleksi shipping_configs: satu dokumen { _id: 'default', store{lat,lng}, roadFactor, volumetricDivisor,
 * maxKgPerPackage, extraPackageFee, sameDayCutoff, methods[], districts[] }.
 */
class ShippingConfig extends MongoModel
{
    protected $table = 'shipping_configs';

    protected $keyType = 'string';

    protected static string $sequence = '';

    public static function current(): static
    {
        return static::query()->find('default') ?? throw new ApiException(
            'Konfigurasi pengiriman belum tersedia. Jalankan "php artisan db:seed" pada backend.', 503);
    }
}
