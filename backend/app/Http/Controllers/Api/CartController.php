<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Product;
use App\Models\Wishlist;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Keranjang & wishlist pembeli (disimpan per pengguna di MongoDB).
 * POST /cart/items · PATCH /cart/items/{productId} · DELETE /cart/items/{productId} · PATCH /cart/select · POST /cart/merge
 * POST /wishlist/{productId}/toggle
 */
class CartController extends Controller
{
    public function add(Request $request): JsonResponse
    {
        $d = $request->validate(['productId' => ['required', 'integer'], 'qty' => ['required', 'integer', 'min:1', 'max:999']]);
        $p = $this->activeProduct($d['productId']);
        if ($p->stock <= 0) {
            throw new ApiException('Stok produk habis.');
        }
        $lines = $this->lines($request);
        $adjusted = false;
        $found = false;
        foreach ($lines as &$l) {
            if ($l['productId'] === $p->id) {
                $want = $l['qty'] + $d['qty'];
                $l['qty'] = min($p->stock, $want);
                $adjusted = $want > $p->stock;
                $l['selected'] = true;
                $found = true;
            }
        }
        unset($l);
        if (! $found) {
            $adjusted = $d['qty'] > $p->stock;
            $lines[] = ['productId' => $p->id, 'qty' => min($p->stock, $d['qty']), 'selected' => true];
        }
        $this->save($request, $lines);

        return ApiResponse::ok(['lines' => $lines, 'adjusted' => $adjusted, 'stock' => $p->stock]);
    }

    /** Ubah jumlah dan/atau status centang satu baris. */
    public function update(Request $request, int $productId): JsonResponse
    {
        $d = $request->validate(['qty' => ['sometimes', 'integer', 'min:1', 'max:999'], 'selected' => ['sometimes', 'boolean']]);
        $lines = $this->lines($request);
        $stock = null;
        foreach ($lines as &$l) {
            if ($l['productId'] === $productId) {
                if (isset($d['qty'])) {
                    $stock = Product::maybe($productId)?->stock ?? 0;
                    $l['qty'] = max(1, min($stock, $d['qty']));
                }
                if (isset($d['selected'])) {
                    $l['selected'] = (bool) $d['selected'];
                }
            }
        }
        unset($l);
        $this->save($request, $lines);

        return ApiResponse::ok(['lines' => $lines, 'adjusted' => isset($d['qty'], $stock) && $d['qty'] > $stock, 'stock' => $stock]);
    }

    public function remove(Request $request, int $productId): JsonResponse
    {
        $lines = array_values(array_filter($this->lines($request), fn ($l) => $l['productId'] !== $productId));
        $this->save($request, $lines);

        return ApiResponse::ok(['lines' => $lines]);
    }

    /** Centang/lepas semua (produk habis tidak pernah tercentang). */
    public function select(Request $request): JsonResponse
    {
        $d = $request->validate(['selected' => ['required', 'boolean']]);
        $lines = $this->lines($request);
        $stocks = Product::query()->whereIn('_id', array_column($lines, 'productId'))->pluck('stock', '_id');
        foreach ($lines as &$l) {
            $l['selected'] = (bool) $d['selected'] && ($stocks[$l['productId']] ?? 0) > 0;
        }
        unset($l);
        $this->save($request, $lines);

        return ApiResponse::ok(['lines' => $lines]);
    }

    /** Menggabungkan keranjang tamu (di memori peramban) ke keranjang akun setelah masuk. */
    public function merge(Request $request): JsonResponse
    {
        $d = $request->validate([
            'lines' => ['present', 'array', 'max:100'],
            'lines.*.productId' => ['required', 'integer'],
            'lines.*.qty' => ['required', 'integer', 'min:1', 'max:999'],
            'lines.*.selected' => ['nullable', 'boolean'],
            'wishlist' => ['nullable', 'array', 'max:200'],
            'wishlist.*' => ['integer'],
        ]);
        $lines = $this->lines($request);
        foreach ($d['lines'] as $in) {
            $p = Product::maybe($in['productId']);
            if (! $p || $p->status !== 'aktif' || $p->stock <= 0) {
                continue;
            }
            $idx = array_search($p->id, array_column($lines, 'productId'), true);
            if ($idx === false) {
                $lines[] = ['productId' => $p->id, 'qty' => min($p->stock, $in['qty']), 'selected' => $in['selected'] ?? true];
            } else {
                $lines[$idx]['qty'] = min($p->stock, $lines[$idx]['qty'] + $in['qty']);
            }
        }
        $this->save($request, $lines);

        if (! empty($d['wishlist'])) {
            $current = (array) (Wishlist::maybe($request->user()->id)?->productIds ?? []);
            $ids = array_values(array_unique(array_map('intval', array_merge($current, Product::query()->whereIn('_id', $d['wishlist'])->get()->map->getKey()->all()))));
            $this->saveWishlist($request->user()->id, $ids);
        }

        return ApiResponse::ok(['lines' => $lines]);
    }

    public function toggleWishlist(Request $request, int $productId): JsonResponse
    {
        $this->activeProduct($productId);
        $uid = $request->user()->id;
        $ids = array_values(array_map('intval', (array) (Wishlist::maybe($uid)?->productIds ?? [])));
        $added = ! in_array($productId, $ids, true);
        $ids = $added ? [...$ids, $productId] : array_values(array_filter($ids, fn ($i) => $i !== $productId));
        $this->saveWishlist($uid, $ids);

        return ApiResponse::ok(['productIds' => $ids, 'added' => $added]);
    }

    // ---------------------------------------------------------------------------------------------

    private function activeProduct(int $id): Product
    {
        $p = Product::lookup($id);
        if ($p->status !== 'aktif') {
            throw ApiException::notFound('Produk tidak tersedia.');
        }

        return $p;
    }

    /** @return array<int,array{productId:int,qty:int,selected:bool}> */
    private function lines(Request $request): array
    {
        return array_values(array_map(
            fn ($l) => ['productId' => (int) $l['productId'], 'qty' => (int) $l['qty'], 'selected' => (bool) ($l['selected'] ?? true)],
            (array) (Cart::maybe($request->user()->id)?->lines ?? []),
        ));
    }

    private function save(Request $request, array $lines): void
    {
        // Upsert langsung: dokumen keranjang hanya berisi `_id` + array, yang membuat insert Eloquent
        // pada laravel-mongodb salah dikira "batch insert" ($documents is not a list).
        Cart::raw(fn ($c) => $c->updateOne(
            ['_id' => $request->user()->id],
            ['$set' => ['lines' => array_values($lines)]],
            ['upsert' => true],
        ));
    }

    /** @param  array<int,int>  $ids */
    private function saveWishlist(int $userId, array $ids): void
    {
        Wishlist::raw(fn ($c) => $c->updateOne(
            ['_id' => $userId],
            ['$set' => ['productIds' => array_values($ids)]],
            ['upsert' => true],
        ));
    }
}
