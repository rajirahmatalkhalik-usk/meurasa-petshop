<?php

namespace App\Models;

/**
 * Koleksi reviews.
 * { id, productId, userId, orderId?, rating, text, date, status: menunggu|tampil|ditinjau|disembunyikan,
 *   aspects{}?, images[]?, replies[{by,name,text,at}]?, modNote? }
 */
class Review extends MongoModel
{
    protected $table = 'reviews';

    protected $keyType = 'int';

    protected static string $sequence = 'reviews';
}
