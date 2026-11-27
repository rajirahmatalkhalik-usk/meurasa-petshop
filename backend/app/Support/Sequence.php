<?php

namespace App\Support;

use App\Models\Counter;
use MongoDB\Operation\FindOneAndUpdate;

/**
 * Penghasil ID berurutan (pengganti auto-increment) untuk MongoDB.
 * Frontend memakai ID angka (1, 2, 3, …), sehingga tiap koleksi memiliki penghitung atomik
 * di koleksi `counters` (operasi $inc + upsert, aman untuk request bersamaan).
 */
final class Sequence
{
    public static function next(string $name): int
    {
        $doc = Counter::raw(fn ($collection) => $collection->findOneAndUpdate(
            ['_id' => $name],
            ['$inc' => ['seq' => 1]],
            ['upsert' => true, 'returnDocument' => FindOneAndUpdate::RETURN_DOCUMENT_AFTER],
        ));

        return (int) $doc['seq'];
    }

    /** Menjamin penghitung tidak lebih kecil dari `$value` (dipakai setelah seeding dengan ID tetap). */
    public static function ensureAtLeast(string $name, int $value): void
    {
        Counter::raw(fn ($collection) => $collection->updateOne(
            ['_id' => $name],
            ['$max' => ['seq' => $value]],
            ['upsert' => true],
        ));
    }
}
