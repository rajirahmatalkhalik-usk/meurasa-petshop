<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use App\Support\Clock;

/** Mencatat aktivitas penting ke koleksi `audit_logs` (ditampilkan di dashboard admin). */
class AuditLogger
{
    public function record(?User $actor, string $action, ?string $ref = null): void
    {
        AuditLog::create([
            'at' => Clock::iso(),
            'actor' => $actor?->name ?? 'Tamu',
            'action' => $action,
            'ref' => $ref,
        ]);
    }
}
