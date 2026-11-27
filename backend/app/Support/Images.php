<?php

namespace App\Support;

/**
 * Gambar hanya boleh berupa unggahan lokal (data URL JPEG/PNG/WebP). Referensi ke layanan luar
 * (mis. ID atau URL Unsplash) dibuang supaya aplikasi tidak pernah memuat gambar dari pihak ketiga.
 */
final class Images
{
    private const LOCAL = '#^data:image/(jpeg|jpg|png|webp);base64,#i';

    public static function isLocal(mixed $ref): bool
    {
        return is_string($ref) && preg_match(self::LOCAL, $ref) === 1;
    }

    /** Satu gambar: data URL yang valid, atau string kosong. */
    public static function one(mixed $ref): string
    {
        return self::isLocal($ref) ? (string) $ref : '';
    }

    /** @return list<string> */
    public static function many(mixed $refs): array
    {
        return array_values(array_filter((array) $refs, [self::class, 'isLocal']));
    }
}
