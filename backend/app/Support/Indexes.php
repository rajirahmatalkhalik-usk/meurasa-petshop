<?php

namespace App\Support;

use Illuminate\Support\Facades\Schema;
use MongoDB\Laravel\Schema\Blueprint;

/**
 * Indeks MongoDB. Idempoten (aman dijalankan berulang). Indeks unik pada email & kode voucher
 * mencegah duplikasi meski ada dua request bersamaan.
 */
final class Indexes
{
    public static function ensure(): void
    {
        $schema = Schema::connection('mongodb');

        $schema->table('users', function (Blueprint $c) {
            $c->unique('email');
            $c->index('role');
            $c->index('shopId');
        });
        $schema->table('products', function (Blueprint $c) {
            $c->index('status');
            $c->index('animal');
            $c->index('category');
            $c->index('shopId');
            $c->index('sku');
        });
        $schema->table('orders', function (Blueprint $c) {
            $c->index('userId');
            $c->index('createdAt');
            $c->index('status');
            $c->index('items.productId');
            $c->index('paymentRefs');
        });
        $schema->table('reviews', function (Blueprint $c) {
            $c->index('productId');
            $c->index('userId');
            $c->index('status');
        });
        $schema->table('vouchers', fn (Blueprint $c) => $c->unique('code'));
        $schema->table('api_tokens', function (Blueprint $c) {
            $c->unique('token');
            $c->index('userId');
            $c->index('expiresAt');
        });
        $schema->table('notifications', fn (Blueprint $c) => $c->index('userId'));
        $schema->table('addresses', fn (Blueprint $c) => $c->index('userId'));
        $schema->table('tickets', fn (Blueprint $c) => $c->index('userId'));
        $schema->table('audit_logs', fn (Blueprint $c) => $c->index('at'));
    }
}
