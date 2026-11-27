<?php

namespace App\Models;

/**
 * Koleksi account_requests: catatan perubahan email/reset sandi oleh admin beserta biaya layanan.
 */
class AccountRequest extends MongoModel
{
    protected $table = 'account_requests';

    protected $keyType = 'int';

    protected static string $sequence = 'account_requests';
}
