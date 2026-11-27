<?php

namespace App\Services;

use App\Models\AccountRequest;
use App\Models\Address;
use App\Models\Animal;
use App\Models\AnimalRequest;
use App\Models\AuditLog;
use App\Models\Cart;
use App\Models\CatRequest;
use App\Models\Category;
use App\Models\Notif;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\Setting;
use App\Models\Shop;
use App\Models\ShippingConfig;
use App\Models\Ticket;
use App\Models\User;
use App\Models\Voucher;
use App\Models\Wishlist;
use Illuminate\Support\Arr;

/**
 * Menyusun "snapshot" data yang boleh dilihat pengguna saat ini, dengan bentuk yang sama dengan state `DB`
 * di frontend. Cakupan data bergantung pada peran:
 *
 *  - tamu     : data katalog publik (produk aktif, kategori, hewan, ongkir, ulasan terbit)
 *  - pembeli  : + data milik sendiri (alamat, pesanan, keranjang, wishlist, notifikasi, tiket, ulasan sendiri)
 *  - penjual  : + produk/pesanan/ulasan/permintaan toko sendiri dan data staf & pembeli yang relevan
 *  - admin    : seluruh data (pengguna, log, tiket, permintaan, ulasan)
 *
 * Kata sandi dan token tidak pernah termasuk.
 */
class SnapshotService
{
    private const LOG_LIMIT = 300;

    /** @return array<string,mixed> */
    public function build(?User $user): array
    {
        $site = Setting::site()->toArray();
        $db = [
            'sessionId' => $user?->id,
            'settings' => Arr::only($site, ['maintenance', 'freeShipMin', 'banner', 'serviceFee']),
            'shipping' => Arr::except(ShippingConfig::current()->toArray(), ['id']),
            'shops' => $this->rows(Shop::query()->orderBy('_id')),
            'categories' => $this->rows(Category::query()->orderBy('name')),
            'animals' => $this->rows(Animal::query()),
            'products' => [], 'users' => [], 'addresses' => [], 'orders' => [], 'reviews' => [], 'logs' => [],
            'cart' => [], 'wishlist' => [], 'vouchers' => [], 'tickets' => [], 'catRequests' => [], 'animalRequests' => [],
            'accountRequests' => [], 'notifs' => [],
        ];

        match (true) {
            $user === null => $this->forGuest($db),
            $user->isAdmin() => $this->forAdmin($db, $user),
            $user->isSeller() => $this->forSeller($db, $user),
            default => $this->forBuyer($db, $user),
        };

        return [
            'db' => $db,
            'meta' => [
                'payment' => app(MidtransClient::class)->publicConfig(),
            ],
        ];
    }

    private function forGuest(array &$db): void
    {
        $db['products'] = $this->rows(Product::query()->where('status', 'aktif')->orderBy('createdAt', 'desc'));
        $db['reviews'] = $this->reviews(Review::query()->where('status', 'tampil')->orderBy('date', 'desc'));
    }

    private function forBuyer(array &$db, User $u): void
    {
        $orders = Order::query()->where('userId', $u->id)->orderBy('createdAt', 'desc')->get();
        $cart = Cart::maybe($u->id);
        $wish = Wishlist::maybe($u->id);

        $refIds = array_merge(
            $orders->flatMap(fn ($o) => array_column((array) $o->items, 'productId'))->all(),
            array_column((array) ($cart?->lines ?? []), 'productId'),
            (array) ($wish?->productIds ?? []),
        );
        $db['products'] = $this->rows(Product::query()
            ->where(fn ($q) => $q->where('status', 'aktif')->orWhereIn('_id', array_values(array_unique($refIds))))
            ->orderBy('createdAt', 'desc'));
        $db['orders'] = $orders->map->toArray()->values()->all();
        $db['users'] = [$u->toArray()];
        $db['addresses'] = $this->rows(Address::query()->where('userId', $u->id)->orderBy('_id'));
        $db['cart'] = array_map(fn ($l) => ['productId' => $l['productId'], 'qty' => $l['qty'], 'selected' => $l['selected'] ?? true], (array) ($cart?->lines ?? []));
        $db['wishlist'] = array_values((array) ($wish?->productIds ?? []));
        $db['notifs'] = $this->rows(Notif::query()->where('userId', $u->id)->orderBy('at', 'desc')->limit(100));
        $db['tickets'] = $this->rows(Ticket::query()->where('userId', $u->id)->orderBy('updatedAt', 'desc'));
        $db['vouchers'] = $this->rows(Voucher::query()->where('active', true));
        $db['reviews'] = $this->reviews(Review::query()
            ->where(fn ($q) => $q->where('status', 'tampil')->orWhere('userId', $u->id))->orderBy('date', 'desc'));
    }

    private function forSeller(array &$db, User $u): void
    {
        $products = Product::query()
            ->where(fn ($q) => $q->where('status', 'aktif')->orWhere('shopId', $u->shopId))
            ->orderBy('createdAt', 'desc')->get();
        $shopProductIds = $products->where('shopId', $u->shopId)->pluck('id')->values()->all();

        $orders = Order::query()->whereIn('items.productId', $shopProductIds)->orderBy('createdAt', 'desc')->get();
        $staff = User::query()->where('shopId', $u->shopId)->get();
        $customerIds = $orders->pluck('userId')->unique()->values()->all();
        $customers = User::query()->whereIn('_id', $customerIds)->get();
        $staffIds = $staff->pluck('id')->all();

        $db['products'] = $products->map->toArray()->values()->all();
        $db['orders'] = $orders->map->toArray()->values()->all();
        $db['users'] = $staff->merge($customers)->unique('id')->map->toArray()->values()->all();
        $db['addresses'] = $this->rows(Address::query()->whereIn('_id', $orders->pluck('addressId')->unique()->values()->all()));
        $db['notifs'] = $this->rows(Notif::query()->where('userId', $u->id)->orderBy('at', 'desc')->limit(100));
        $db['vouchers'] = $this->rows(Voucher::query()->where('active', true));
        $db['reviews'] = $this->reviews(Review::query()
            ->whereIn('productId', $shopProductIds)->whereIn('status', ['tampil', 'ditinjau'])->orderBy('date', 'desc'));
        $db['catRequests'] = $this->rows(CatRequest::query()->whereIn('sellerId', $staffIds)->orderBy('createdAt', 'desc'));
        $db['animalRequests'] = $this->rows(AnimalRequest::query()->whereIn('sellerId', $staffIds)->orderBy('createdAt', 'desc'));
    }

    private function forAdmin(array &$db, User $u): void
    {
        $db['products'] = $this->rows(Product::query()->orderBy('createdAt', 'desc'));
        $db['orders'] = $this->rows(Order::query()->orderBy('createdAt', 'desc'));
        $db['users'] = $this->rows(User::query()->orderBy('_id'));
        $db['addresses'] = $this->rows(Address::query()->orderBy('_id'));
        $db['notifs'] = $this->rows(Notif::query()->where('userId', $u->id)->orderBy('at', 'desc')->limit(100));
        $db['vouchers'] = $this->rows(Voucher::query()->orderBy('_id'));
        $db['reviews'] = $this->reviews(Review::query()->orderBy('date', 'desc'));
        $db['tickets'] = $this->rows(Ticket::query()->orderBy('updatedAt', 'desc'));
        $db['catRequests'] = $this->rows(CatRequest::query()->orderBy('createdAt', 'desc'));
        $db['animalRequests'] = $this->rows(AnimalRequest::query()->orderBy('createdAt', 'desc'));
        $db['accountRequests'] = $this->rows(AccountRequest::query()->orderBy('at', 'desc'));
        $db['logs'] = $this->rows(AuditLog::query()->orderBy('at', 'desc')->limit(self::LOG_LIMIT));
    }

    /** @return array<int,array<string,mixed>> */
    private function rows($query): array
    {
        return $query->get()->map->toArray()->values()->all();
    }

    /** Ulasan + nama penulis (tabel users tidak dibuka untuk umum, tetapi nama penulis memang tampil di halaman produk). */
    private function reviews($query): array
    {
        $reviews = $query->get();
        $names = User::query()->whereIn('_id', $reviews->pluck('userId')->unique()->values()->all())->get()->pluck('name', 'id');

        return $reviews->map(function (Review $r) use ($names) {
            return $r->toArray() + ['userName' => $names[$r->userId] ?? 'Pengguna'];
        })->values()->all();
    }
}
