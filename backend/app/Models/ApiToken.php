<?php

namespace App\Models;

/**
 * Koleksi api_tokens: token login. Hanya hash SHA-256 yang disimpan. { token, userId, createdAt, expiresAt, lastUsedAt }.
 */
class ApiToken extends MongoModel
{
    protected $table = 'api_tokens';

    protected $keyType = 'string';

    protected static string $sequence = '';
}
