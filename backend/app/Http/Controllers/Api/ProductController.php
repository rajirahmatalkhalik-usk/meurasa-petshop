<?php

namespace App\Http\Controllers\Api;

use App\Support\Images;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\ProductRequest;
use App\Models\Animal;
use App\Models\Cart;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Review;
use App\Models\Shop;
use App\Models\User;
use App\Models\Wishlist;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use App\Support\Clock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET    /products            katalog: pencarian, filter, urutan, paginasi (publik)
 * GET    /products/{id}       detail (publik; produk draf hanya untuk staf)
 * POST   /products            tambah   (penjual dengan hak "produk" / admin)
 * PUT    /products/{id}       ubah
 * DELETE /products/{id}       hapus
 * PATCH  /products/{id}/stock ubah stok
 */
class ProductController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $staff = $user && ($user->isAdmin() || $user->isSeller());

        $q = Product::query();
        $status = $staff ? $request->query('status', 'aktif') : 'aktif';
        if ($status !== 'semua') {
            $q->where('status', $status === 'draf' ? 'draf' : 'aktif');
        }
        if ($staff && $user->isSeller() && $request->boolean('mine')) {
            $q->where('shopId', $user->shopId);
        }
        if (($term = trim((string) $request->query('q', ''))) !== '') {
            $like = $this->likeTerm($term);
            $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('brand', 'like', $like)->orWhere('sku', 'like', $like));
        }
        if ($animals = $this->listParam($request, 'animal')) {
            $q->whereIn('animal', $animals);
        }
        if ($cats = $this->listParam($request, 'category')) {
            $q->whereIn('category', $cats);
        }
        if ($request->filled('min_price')) {
            $q->where('price', '>=', (int) $request->query('min_price'));
        }
        if ($request->filled('max_price')) {
            $q->where('price', '<=', (int) $request->query('max_price'));
        }
        if ($request->boolean('in_stock')) {
            $q->where('stock', '>', 0);
        }
        if ($request->boolean('promo')) {
            $q->where('compareAt', '>', 0);
        }

        $sort = (string) $request->query('sort', 'relevan');
        $groups = array_map('intval', $this->listParam($request, 'rating'));
        $page = max(1, (int) $request->query('page', 1));
        $per = max(1, min(100, (int) $request->query('per_page', 9)));

        // Filter/urutan rating memerlukan rata-rata ulasan terbit → dihitung di memori (skala toko kecil).
        if ($groups || $sort === 'rating') {
            $ratings = $this->ratingMap(null);
            $all = $q->orderBy('_id')->get()->map(fn (Product $p) => $this->present($p, $ratings[$p->id] ?? null));
            if ($groups) {
                $all = $all->filter(fn ($p) => in_array($p['ratingCount'] ? min(5, max(1, (int) floor($p['ratingAvg'] + 0.5))) : 0, $groups, true));
            }
            if ($sort === 'rating') {
                $all = $all->sort(fn ($a, $b) => [$b['ratingAvg'], $b['ratingCount']] <=> [$a['ratingAvg'], $a['ratingCount']]);
            } else {
                $all = $this->sortRows($all, $sort);
            }
            $total = $all->count();
            $items = $all->slice(($page - 1) * $per, $per)->values()->all();

            return ApiResponse::paginated($items, $this->meta($page, $per, $total));
        }

        match ($sort) {
            'terbaru' => $q->orderBy('createdAt', 'desc')->orderBy('_id', 'desc'),
            'termurah' => $q->orderBy('price', 'asc')->orderBy('_id'),
            'termahal' => $q->orderBy('price', 'desc')->orderBy('_id'),
            'terlaris' => $q->orderBy('sold', 'desc')->orderBy('_id'),
            default => $q->orderBy('_id'),
        };
        $total = (clone $q)->count();
        $rows = $q->skip(($page - 1) * $per)->take($per)->get();
        $ratings = $this->ratingMap($rows->map->getKey()->all());
        $items = $rows->map(fn (Product $p) => $this->present($p, $ratings[$p->id] ?? null))->values()->all();

        return ApiResponse::paginated($items, $this->meta($page, $per, $total));
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $p = Product::lookup($id);
        $user = $request->user();
        $staff = $user && ($user->isAdmin() || $user->isSeller());
        if ($p->status !== 'aktif' && ! $staff) {
            throw ApiException::notFound();
        }

        return ApiResponse::ok($this->present($p, $this->ratingMap([$p->id])[$p->id] ?? null));
    }

    public function store(ProductRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $this->payload($request);
        $this->assertReferences($data);
        $this->assertSkuFree($data['sku'], null);

        $product = Product::create($data + [
            'shopId' => $user->isSeller() ? (int) $user->shopId : (int) ($request->input('shopId') ?: Shop::query()->orderBy('_id')->value('_id')),
            'sold' => 0,
            'createdAt' => Clock::iso(),
        ]);
        $this->audit->record($user, "Menambah produk \"{$product->name}\"");

        return ApiResponse::created($product->toArray(), 'Produk disimpan');
    }

    public function update(ProductRequest $request, int $id): JsonResponse
    {
        $product = $this->ownedProduct($request->user(), $id);
        $data = $this->payload($request);
        $this->assertReferences($data, $product);
        $this->assertSkuFree($data['sku'], $product->id);

        $product->fill($data);
        // Properti opsional yang dikosongkan harus benar-benar dihapus dari dokumen.
        foreach (['compareAt', 'size'] as $opt) {
            if (! array_key_exists($opt, $data)) {
                $product->offsetUnset($opt);
            }
        }
        $product->save();
        $this->audit->record($request->user(), "Mengubah produk \"{$product->name}\"");

        return ApiResponse::ok($product->fresh()->toArray(), 'Produk disimpan');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $product = $this->ownedProduct($request->user(), $id);
        if (Order::query()->where('items.productId', $product->id)->exists()) {
            throw ApiException::conflict('Produk ini sudah pernah dipesan sehingga tidak dapat dihapus. Ubah statusnya menjadi Draf agar tidak tampil di katalog.');
        }
        // Bersihkan referensi di keranjang & wishlist pembeli.
        Cart::raw(fn ($c) => $c->updateMany([], ['$pull' => ['lines' => ['productId' => $product->id]]]));
        Wishlist::raw(fn ($c) => $c->updateMany([], ['$pull' => ['productIds' => $product->id]]));
        Review::query()->where('productId', $product->id)->delete();
        $name = $product->name;
        $product->delete();
        $this->audit->record($request->user(), "Menghapus produk #{$id} (\"{$name}\")");

        return ApiResponse::ok(null, 'Produk dihapus');
    }

    public function updateStock(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['stock' => ['required', 'integer', 'min:0', 'max:1000000']]);
        $product = $this->ownedProduct($request->user(), $id);
        $product->stock = (int) $data['stock'];
        $product->save();
        $this->audit->record($request->user(), "Memperbarui stok produk #{$id} menjadi {$product->stock}");

        return ApiResponse::ok($product->toArray(), 'Stok diperbarui');
    }

    // ---------------------------------------------------------------------------------------------

    /** Data produk yang boleh diubah klien; `sold`, `createdAt`, `shopId` tidak pernah diterima dari klien. */
    private function payload(ProductRequest $request): array
    {
        $v = $request->validated();
        $images = Images::many($v['images'] ?? []);   // hanya unggahan lokal
        $data = [
            'name' => trim($v['name']),
            'brand' => trim((string) ($v['brand'] ?? '')),
            'sku' => trim($v['sku']),
            'animal' => $v['animal'],
            'category' => $v['category'],
            'price' => (int) $v['price'],
            'stock' => (int) $v['stock'],
            'weight' => trim((string) ($v['weight'] ?? '')),
            'ship' => [
                'grams' => (int) $v['ship']['grams'], 'l' => (int) $v['ship']['l'], 'w' => (int) $v['ship']['w'],
                'h' => (int) $v['ship']['h'], 'simulated' => (bool) $v['ship']['simulated'],
            ],
            'colorVariants' => (bool) ($v['colorVariants'] ?? false),
            'images' => $images,
            'image' => $images[0] ?? '',
            'description' => trim((string) ($v['description'] ?? '')),
            'status' => $v['status'],
        ];
        if (! empty($v['compareAt'])) {
            $data['compareAt'] = (int) $v['compareAt'];
        }
        if (! empty(trim((string) ($v['size'] ?? '')))) {
            $data['size'] = trim($v['size']);
        }

        return $data;
    }

    /** Kategori/hewan harus ada dan aktif (kecuali tidak berubah pada produk yang sedang diedit). */
    private function assertReferences(array $data, ?Product $existing = null): void
    {
        foreach ([['animal', Animal::class, 'Jenis hewan'], ['category', Category::class, 'Kategori']] as [$field, $model, $label]) {
            if ($existing && $existing->{$field} === $data[$field]) {
                continue;
            }
            $ref = $model::maybe($data[$field]);
            if (! $ref || $ref->status !== 'aktif') {
                throw new ApiException("{$label} tidak tersedia atau sudah dinonaktifkan.");
            }
        }
    }

    private function assertSkuFree(string $sku, ?int $exceptId): void
    {
        $q = Product::query()->where('sku', $sku);
        if ($exceptId !== null) {
            $q->where('_id', '!=', $exceptId);
        }
        if ($q->exists()) {
            throw new ApiException('SKU sudah dipakai produk lain.', 422);
        }
    }

    /** Penjual hanya boleh mengubah produk tokonya sendiri. */
    private function ownedProduct(User $user, int $id): Product
    {
        $p = Product::lookup($id);
        if ($user->isSeller() && (int) $p->shopId !== (int) $user->shopId) {
            throw ApiException::forbidden('Produk ini bukan milik toko Anda.');
        }

        return $p;
    }

    /** @param  array<int,int>|null  $ids  null = semua produk */
    private function ratingMap(?array $ids): array
    {
        $q = Review::query()->where('status', 'tampil');
        if ($ids !== null) {
            $q->whereIn('productId', $ids);
        }
        $out = [];
        foreach ($q->get(['productId', 'rating']) as $r) {
            $out[$r->productId][] = (int) $r->rating;
        }

        return array_map(fn ($list) => ['avg' => array_sum($list) / count($list), 'count' => count($list)], $out);
    }

    private function present(Product $p, ?array $rating): array
    {
        return $p->toArray() + [
            'ratingAvg' => $rating ? round($rating['avg'], 2) : 0,
            'ratingCount' => $rating['count'] ?? 0,
        ];
    }

    private function sortRows($rows, string $sort)
    {
        return match ($sort) {
            'terbaru' => $rows->sortByDesc(fn ($p) => $p['createdAt'] ?? ''),
            'termurah' => $rows->sortBy('price'),
            'termahal' => $rows->sortByDesc('price'),
            'terlaris' => $rows->sortByDesc('sold'),
            default => $rows,
        };
    }

    private function meta(int $page, int $per, int $total): array
    {
        return ['page' => $page, 'per_page' => $per, 'total' => $total, 'last_page' => max(1, (int) ceil($total / $per))];
    }
}
