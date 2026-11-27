<?php

namespace App\Models;

/**
 * Koleksi products.
 * { id, name, brand, animal, category, price, compareAt?, stock, sold, weight, size?, ship{grams,l,w,h,simulated},
 *   createdAt, shopId, colorVariants?, images[], image, description, status: aktif|draf, sku }
 */
class Product extends MongoModel
{
    protected $table = 'products';

    protected $keyType = 'int';

    protected static string $sequence = 'products';
}
