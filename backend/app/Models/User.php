<?php

namespace App\Models;

/**
 * Koleksi users.
 * { id, name, email, phone, role: pembeli|penjual|admin, password(hash bcrypt), status, joined,
 *   avatar?, shopId?, staffRole?, perms[]?, notifPrefs{}?, resetPending? }
 *
 * Kata sandi TIDAK pernah dikirim ke klien ($hidden).
 */
class User extends MongoModel
{
    protected $table = 'users';

    protected $keyType = 'int';

    protected static string $sequence = 'users';

    /** `demo`: penanda lama dari data contoh yang mungkin masih ada di database; tidak pernah dikirim ke klien. */
    protected $hidden = ['password', 'demo'];

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isSeller(): bool
    {
        return $this->role === 'penjual';
    }

    public function isBuyer(): bool
    {
        return $this->role === 'pembeli';
    }

    /** Admin memiliki semua hak; penjual hanya hak yang tercantum di `perms`. */
    public function hasPerm(string $perm): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        return $this->isSeller() && in_array($perm, (array) ($this->perms ?? []), true);
    }
}
