<?php

namespace App\Models;

/**
 * Koleksi audit_logs: log aktivitas. { id, at, actor, action, ref? }.
 */
class AuditLog extends MongoModel
{
    protected $table = 'audit_logs';

    protected $keyType = 'int';

    protected static string $sequence = 'audit_logs';
}
