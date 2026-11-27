<?php

namespace App\Models;

use App\Support\Sequence;
use MongoDB\Laravel\Eloquent\Model;

/**
 * Model dasar semua koleksi MongoDB.
 *
 * - Kunci utama (`_id`) memakai ID aplikasi (angka berurutan atau slug/nomor string) — bukan ObjectId —
 *   sehingga bentuk data JSON identik dengan yang dipakai frontend (`id`).
 * - Tanpa created_at/updated_at otomatis: waktu disimpan sebagai string ISO oleh service/controller.
 * - `toArray()` mengganti `_id` menjadi `id` dan membuang nilai null agar properti opsional frontend tetap "tidak ada".
 */
abstract class MongoModel extends Model
{
    protected $connection = 'mongodb';

    public $timestamps = false;

    public $incrementing = false;

    protected $guarded = [];

    protected $keyType = 'int';

    /** Nama penghitung di koleksi `counters`; kosong = ID harus diberikan manual. */
    protected static string $sequence = '';

    protected static function booted(): void
    {
        static::creating(function (MongoModel $model): void {
            if ($model->getKey() === null && static::$sequence !== '') {
                $model->setAttribute('_id', Sequence::next(static::$sequence));
            }
        });
    }

    /**
     * `_id` boleh diisi lewat create()/fill(). Secara bawaan Eloquent menolak (diam-diam) mass-assignment
     * atribut berawalan "_" — akibatnya ID aplikasi (mis. "MRS-…", "BTN-…", slug kategori) terbuang dan
     * MongoDB membuat ObjectId acak.
     */
    public function isFillable($key)
    {
        return $key === '_id' || parent::isFillable($key);
    }

    /**
     * Selalu menyisipkan SATU dokumen dengan insertOne.
     *
     * Eloquent biasa memakai `Query\Builder::insert()` untuk model non-incrementing, dan metode itu menebak
     * "batch insert" bila SEMUA nilai atribut berupa array — insertMany lalu gagal dengan
     * "$documents is not a list". Memakai insertGetId (insertOne) menutup seluruh kemungkinan itu.
     */
    protected function performInsert(\Illuminate\Database\Eloquent\Builder $query)
    {
        if ($this->fireModelEvent('creating') === false) {
            return false;
        }

        $attributes = $this->getAttributesForInsert();
        if ($attributes === []) {
            return true;
        }

        $query->getQuery()->insertGetId($attributes);

        $this->exists = true;
        $this->wasRecentlyCreated = true;
        $this->fireModelEvent('created', false);

        return true;
    }

    /** `$model->id` selalu mengembalikan ID aplikasi (= `_id`). */
    public function getIdAttribute($value = null)
    {
        return $this->attributes['_id'] ?? $value;
    }

    public function toArray(): array
    {
        $a = parent::toArray();
        if (array_key_exists('_id', $a)) {
            $a = ['id' => $a['_id']] + $a;
            unset($a['_id']);
        }

        return array_filter($a, static fn ($v) => $v !== null);
    }

    /** Ambil satu dokumen berdasarkan ID aplikasi, atau lempar ModelNotFoundException (→ HTTP 404). */
    public static function lookup(int|string $id): static
    {
        $m = new static;

        return static::query()->findOrFail($m->keyType === 'int' ? (int) $id : (string) $id);
    }

    public static function maybe(int|string|null $id): ?static
    {
        if ($id === null || $id === '') {
            return null;
        }
        $m = new static;

        return static::query()->find($m->keyType === 'int' ? (int) $id : (string) $id);
    }
}
