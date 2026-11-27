<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Kesalahan bisnis yang aman ditampilkan ke pengguna (pesan berbahasa Indonesia + kode HTTP).
 * Dirender menjadi JSON oleh bootstrap/app.php.
 */
class ApiException extends RuntimeException
{
    public function __construct(string $message, private readonly int $status = 422)
    {
        parent::__construct($message);
    }

    public function status(): int
    {
        return $this->status;
    }

    public static function forbidden(string $message = 'Anda tidak memiliki akses untuk tindakan ini.'): self
    {
        return new self($message, 403);
    }

    public static function notFound(string $message = 'Data tidak ditemukan.'): self
    {
        return new self($message, 404);
    }

    public static function conflict(string $message): self
    {
        return new self($message, 409);
    }
}
