<?php

namespace App\Models;

/**
 * Koleksi orders. ID berupa nomor pesanan string "MRS-YYMMDD-NNNN".
 * { id, userId, items[{productId,qty,price}], shipping, courier, payment, status, createdAt, addressId,
 *   resi?, discount?, voucher?, shipNote?, timeline[{status,at,note}] }
 */
class Order extends MongoModel
{
    protected $table = 'orders';

    protected $keyType = 'string';

    /** Token Snap tidak dikirim ke klien lewat snapshot/daftar pesanan. */
    protected $hidden = ['paymentSnapToken', 'paymentRefs', 'paymentAttempt'];

    protected static string $sequence = '';

    public function total(): int
    {
        $sum = 0;
        foreach ((array) $this->items as $it) {
            $sum += (int) $it['price'] * (int) $it['qty'];
        }

        return $sum + (int) $this->shipping - (int) ($this->discount ?? 0);
    }

    /** Pesanan dianggap "terbayar" bila belum dibatalkan dan tidak lagi menunggu pembayaran. */
    public function isPaid(): bool
    {
        return ! in_array($this->status, ['menunggu_pembayaran', 'dibatalkan'], true);
    }
}
