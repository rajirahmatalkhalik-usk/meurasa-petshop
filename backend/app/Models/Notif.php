<?php

namespace App\Models;

/**
 * Koleksi notifications: notifikasi dalam aplikasi. { id, userId, type, text, at, read, link? }.
 */
class Notif extends MongoModel
{
    protected $table = 'notifications';

    protected $keyType = 'int';

    protected static string $sequence = 'notifications';
}
