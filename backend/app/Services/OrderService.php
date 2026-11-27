<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\Address;
use App\Models\Cart;
use App\Models\Order;
use App\Models\Product;
use App\Models\ShippingConfig;
use App\Models\Setting;
use App\Models\User;
use App\Models\Voucher;
use App\Support\Clock;
use App\Support\Domain;
use App\Support\Sequence;

/**
 * Seluruh logika pesanan. Harga, ongkir, diskon, dan stok DIHITUNG ULANG di server —
 * nilai dari klien tidak dipercaya.
 */
class OrderService
{
    public function __construct(
        private readonly ShippingCalculator $shipping,
        private readonly VoucherChecker $vouchers,
        private readonly Notifier $notifier,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * Membuat pesanan dari baris keranjang yang terpilih.
     *
     * @param  array{addressId:int,methodId:string,payment:string,voucher?:string|null}  $in
     */
    public function place(User $user, array $in): Order
    {
        $address = Address::query()->where('_id', (int) $in['addressId'])->where('userId', $user->id)->first();
        if (! $address) {
            throw new ApiException('Alamat pengiriman tidak valid.');
        }

        $cart = Cart::maybe($user->id);
        $selected = array_values(array_filter((array) ($cart?->lines ?? []), fn ($l) => $l['selected'] ?? true));

        /** @var array<int,array{p:Product,qty:int}> $lines */
        $lines = [];
        foreach ($selected as $l) {
            $p = Product::maybe($l['productId']);
            if (! $p || $p->status !== 'aktif' || $p->stock <= 0) {
                continue; // produk habis/nonaktif tidak ikut checkout (sama seperti tampilan checkout)
            }
            $qty = (int) $l['qty'];
            if ($qty > $p->stock) {
                throw new ApiException("Stok \"{$p->name}\" tidak mencukupi (tersisa {$p->stock}).");
            }
            $lines[] = ['p' => $p, 'qty' => $qty];
        }
        if (! $lines) {
            throw new ApiException('Tidak ada produk terpilih di keranjang.');
        }
        $subtotal = array_sum(array_map(fn ($l) => $l['p']->price * $l['qty'], $lines));

        // --- Ongkir ---
        $cfg = ShippingConfig::current()->toArray();
        $method = collect($cfg['methods'])->firstWhere('id', $in['methodId']);
        if (! $method) {
            throw new ApiException('Metode pengiriman tidak dikenal.');
        }
        $district = collect($cfg['districts'])->firstWhere('name', $address->district);
        $shipLines = array_map(fn ($l) => ['ship' => $l['p']->ship, 'qty' => $l['qty']], $lines);
        $quote = $this->shipping->quote($cfg, $district, $shipLines, $method);
        if (! $quote['available']) {
            throw new ApiException($quote['reason'] ?? 'Metode pengiriman tidak tersedia untuk alamat ini.');
        }
        $freeShipMin = (int) (Setting::site()->freeShipMin ?? 0);
        $freeShip = $method['id'] === 'meurasa-ba' && $subtotal >= $freeShipMin;
        $shipping = $freeShip ? 0 : $quote['price'];

        // --- Voucher ---
        $discount = 0;
        $voucherCode = null;
        if (! empty($in['voucher'])) {
            $voucherCode = strtoupper(trim($in['voucher']));
            $v = Voucher::query()->where('code', $voucherCode)->first();
            $res = $this->vouchers->check($v?->toArray(), $subtotal, Clock::todayUtc());
            if (! $res['ok']) {
                throw new ApiException($res['reason']);
            }
            $discount = $res['discount'];
        }

        // --- Stok: kurangi secara atomik; bila ada yang gagal, kembalikan yang sudah dikurangi ---
        $reserved = [];
        foreach ($lines as $l) {
            if (! $this->reserveStock($l['p']->id, $l['qty'])) {
                $this->releaseStock($reserved);
                throw new ApiException("Stok \"{$l['p']->name}\" tidak mencukupi.");
            }
            $reserved[] = ['productId' => $l['p']->id, 'qty' => $l['qty']];
        }

        // `payment` = id kanal ("bca", "alfamart", …) atau "cod"; label tampilan ditentukan server.
        $cod = $in['payment'] === 'cod';
        $paymentLabel = $cod ? (string) config('meurasa.payment.cod_label') : (string) config("meurasa.payment.channels.{$in['payment']}.label");
        $now = Clock::iso();
        $note = null;
        if ($method['id'] !== 'ambil') {
            $note = sprintf('Simulasi: %s km, berat dikenakan %d kg, %d paket%s',
                number_format($quote['distanceKm'], 1, '.', ''), $quote['chargeKg'], $quote['packages'], $freeShip ? ', promo gratis ongkir' : '');
        }

        try {
            $order = Order::create([
                '_id' => 'MRS-'.Clock::wib()->format('ymd').'-'.str_pad((string) (169 + Sequence::next('orders')), 4, '0', STR_PAD_LEFT),
                'userId' => $user->id,
                'items' => array_map(fn ($l) => ['productId' => $l['p']->id, 'qty' => $l['qty'], 'price' => $l['p']->price], $lines),
                'shipping' => $shipping,
                'courier' => $method['name'],
                'payment' => $paymentLabel,
                'paymentChannel' => $in['payment'],
                'addressId' => $address->id,
                'createdAt' => $now,
                'discount' => $discount ?: null,
                'voucher' => $discount ? $voucherCode : null,
                'shipNote' => $note,
                'status' => $cod ? 'diproses' : 'menunggu_pembayaran',
                'timeline' => [[
                    'status' => 'Pesanan dibuat',
                    'at' => $now,
                    'note' => $cod ? 'Bayar di tempat saat paket diterima' : (config('meurasa.payment.driver') === 'simulation' ? 'Menunggu pembayaran (simulasi)' : 'Menunggu pembayaran'),
                ]],
            ]);
        } catch (\Throwable $e) {
            $this->releaseStock($reserved);
            throw $e;
        }

        if ($discount && $voucherCode) {
            Voucher::query()->where('code', $voucherCode)->increment('used');
        }

        // Hanya baris yang dipesan dihapus dari keranjang.
        $orderedIds = array_column($reserved, 'productId');
        $cart->lines = array_values(array_filter((array) $cart->lines, fn ($l) => ! in_array($l['productId'], $orderedIds, true)));
        $cart->save();

        $this->notifier->send($user, 'pesanan', "Pesanan {$order->id} berhasil dibuat.", "/pesanan/{$order->id}");
        $this->audit->record($user, "Membuat pesanan {$order->id}");

        return $order;
    }

    /** Pembayaran disimulasikan: tidak ada uang yang berpindah. */
    public function pay(Order $order, User $actor): Order
    {
        if (config('meurasa.payment.driver') !== 'simulation') {
            throw new ApiException('Simulasi pembayaran dinonaktifkan. Gunakan pembayaran online.', 403);
        }
        if ($actor->id !== $order->userId && ! $actor->isAdmin()) {
            throw ApiException::forbidden();
        }
        if ($order->status !== 'menunggu_pembayaran') {
            throw new ApiException('Pesanan ini tidak sedang menunggu pembayaran.');
        }
        $order->status = 'diproses';
        $order->timeline = [...(array) $order->timeline, [
            'status' => 'Pembayaran terverifikasi (simulasi)',
            'at' => Clock::iso(),
            'note' => 'Simulasi prototipe — tidak ada dana yang ditransfer',
        ]];
        $order->save();

        $this->notifier->send($order->userId, 'pembayaran', "Pembayaran simulasi untuk {$order->id} tercatat.", "/pesanan/{$order->id}");
        $this->audit->record($actor, "Simulasi pembayaran {$order->id}");

        return $order;
    }

    /**
     * Pembatalan oleh sistem (pembayaran gagal/kedaluwarsa): stok & voucher dikembalikan.
     * Hanya untuk pesanan yang masih menunggu pembayaran; aman dipanggil berulang.
     */
    public function cancelSystem(Order $order, string $reason): Order
    {
        if ($order->status !== 'menunggu_pembayaran') {
            return $order;
        }
        $this->releaseStock(array_map(fn ($i) => ['productId' => $i['productId'], 'qty' => $i['qty']], (array) $order->items));
        if ($order->voucher) {
            Voucher::query()->where('code', $order->voucher)->where('used', '>', 0)->decrement('used');
        }
        $order->status = 'dibatalkan';
        $order->timeline = [...(array) $order->timeline, ['status' => Domain::ORDER_STATUS_LABEL['dibatalkan'], 'at' => Clock::iso(), 'note' => $reason]];
        $order->save();

        $this->notifier->send($order->userId, 'pesanan', "Pesanan {$order->id} dibatalkan: {$reason}.", "/pesanan/{$order->id}");

        return $order;
    }

    /** Mengubah status sesuai alur: pembeli hanya boleh menandai "selesai"; staf mengikuti urutan alur atau membatalkan. */
    public function changeStatus(Order $order, User $actor, string $status, ?string $resi = null): Order
    {
        $current = $order->status;

        if ($actor->isBuyer()) {
            if ($order->userId !== $actor->id) {
                throw ApiException::forbidden();
            }
            if (! ($current === 'dikirim' && $status === 'selesai')) {
                throw ApiException::forbidden('Pembeli hanya dapat mengonfirmasi pesanan yang sudah dikirim.');
            }
        } else {
            if ($actor->isSeller()) {
                if (! $actor->hasPerm('pesanan')) {
                    throw ApiException::forbidden();
                }
                $this->assertOrderBelongsToShop($order, $actor);
            }
            $this->assertStaffTransition($current, $status, $resi);
        }

        if ($status === 'dibatalkan') {
            $this->releaseStock(array_map(fn ($i) => ['productId' => $i['productId'], 'qty' => $i['qty']], (array) $order->items));
            if ($order->voucher) {
                Voucher::query()->where('code', $order->voucher)->where('used', '>', 0)->decrement('used');
            }
        }

        $label = Domain::ORDER_STATUS_LABEL[$status];
        $order->status = $status;
        if ($resi) {
            $order->resi = $resi;
        }
        $order->timeline = [...(array) $order->timeline, [
            'status' => $label,
            'at' => Clock::iso(),
            'note' => $resi ? "No. resi {$resi}" : "Status diperbarui menjadi {$label}",
        ]];
        $order->save();

        $this->notifier->send(
            $order->userId,
            $status === 'dikirim' ? 'pengiriman' : 'pesanan',
            "Pesanan {$order->id}: {$label}".($resi ? " (resi {$resi})" : '').'.',
            "/pesanan/{$order->id}",
        );
        $this->audit->record($actor, "Mengubah status {$order->id} menjadi {$label}");

        return $order;
    }

    private function assertStaffTransition(string $current, string $next, ?string $resi): void
    {
        if ($current === $next) {
            throw new ApiException('Pesanan sudah berstatus tersebut.');
        }
        if ($next === 'dibatalkan') {
            if (! in_array($current, ['menunggu_pembayaran', 'diproses'], true)) {
                throw new ApiException('Pesanan pada tahap ini tidak dapat dibatalkan.');
            }

            return;
        }
        if ($current === 'menunggu_pembayaran') {
            throw new ApiException('Pesanan belum dibayar. Pembayaran harus dikonfirmasi terlebih dahulu.');
        }
        $flow = Domain::ORDER_FLOW;
        $i = array_search($current, $flow, true);
        if ($i === false || ($flow[$i + 1] ?? null) !== $next) {
            throw new ApiException('Perubahan status tidak sesuai alur pesanan.');
        }
        if ($next === 'dikirim' && strlen(trim((string) $resi)) < 6) {
            throw new ApiException('Nomor resi wajib diisi (minimal 6 karakter) saat pesanan dikirim.');
        }
    }

    private function assertOrderBelongsToShop(Order $order, User $seller): void
    {
        $ids = array_column((array) $order->items, 'productId');
        $ok = Product::query()->whereIn('_id', $ids)->where('shopId', $seller->shopId)->exists();
        if (! $ok) {
            throw ApiException::forbidden('Pesanan ini bukan milik toko Anda.');
        }
    }

    /** Kurangi stok bila mencukupi (satu operasi atomik di MongoDB). */
    private function reserveStock(int $productId, int $qty): bool
    {
        $res = Product::raw(fn ($c) => $c->updateOne(
            ['_id' => $productId, 'stock' => ['$gte' => $qty]],
            ['$inc' => ['stock' => -$qty, 'sold' => $qty]],
        ));

        return $res->getModifiedCount() === 1;
    }

    /** @param array<int,array{productId:int,qty:int}> $items */
    private function releaseStock(array $items): void
    {
        foreach ($items as $it) {
            Product::raw(fn ($c) => $c->updateOne(['_id' => (int) $it['productId']], ['$inc' => ['stock' => (int) $it['qty'], 'sold' => -(int) $it['qty']]]));
        }
    }
}
