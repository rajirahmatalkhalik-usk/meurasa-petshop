<?php

namespace App\Services;

use App\Models\Notif;
use App\Models\User;
use App\Support\Clock;
use App\Support\Domain;

/** Notifikasi dalam aplikasi (tidak ada email/WA). Menghormati preferensi notifikasi pengguna. */
class Notifier
{
    public function send(int|User|null $user, string $type, string $text, ?string $link = null): void
    {
        $u = $user instanceof User ? $user : ($user === null ? null : User::maybe($user));
        if (! $u) {
            return;
        }
        $prefs = array_merge(Domain::NOTIF_DEFAULT_PREFS, (array) ($u->notifPrefs ?? []));
        if (! ($prefs[$type] ?? false)) {
            return;
        }
        Notif::create([
            'userId' => $u->id,
            'type' => $type,
            'text' => $text,
            'at' => Clock::iso(),
            'read' => false,
            'link' => $link,
        ]);
    }
}
