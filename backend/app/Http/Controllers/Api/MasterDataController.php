<?php

namespace App\Http\Controllers\Api;

use App\Support\Images;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Animal;
use App\Models\Category;
use App\Models\Product;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use App\Support\Domain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Master data kategori & jenis hewan (admin). Rute memberi parameter `kind` = categories | animals.
 * GET /{kind} publik; POST /{kind}; PUT /{kind}/{id}; PATCH /{kind}/{id}/status
 */
class MasterDataController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    private function model(string $kind): string
    {
        return $kind === 'animals' ? Animal::class : Category::class;
    }

    private function label(string $kind): string
    {
        return $kind === 'animals' ? 'jenis hewan' : 'kategori';
    }

    public function index(string $kind): JsonResponse
    {
        $m = $this->model($kind);

        return ApiResponse::ok($m::query()->orderBy('name')->get()->map->toArray()->values()->all());
    }

    public function store(Request $request, string $kind): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:60'], 'blurb' => ['nullable', 'string', 'max:80'], 'image' => ['nullable', 'string', 'max:700000']]);
        $name = trim($data['name']);
        $slug = Domain::slugify($name);
        $this->assertNameAllowed($kind, $name, $slug, null);

        $m = $this->model($kind);
        $doc = $kind === 'animals'
            ? ['_id' => $slug, 'name' => $name, 'image' => Images::one($data['image'] ?? ''), 'blurb' => $data['blurb'] ?? 'Perlengkapan', 'status' => 'aktif']
            : ['_id' => $slug, 'name' => $name, 'status' => 'aktif'];
        $item = $m::create($doc);
        $this->audit->record($request->user(), "Menambah {$this->label($kind)} \"{$name}\"");

        return ApiResponse::created($item->toArray(), 'Data disimpan');
    }

    public function update(Request $request, string $kind, string $id): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:60'], 'blurb' => ['nullable', 'string', 'max:80'], 'image' => ['nullable', 'string', 'max:700000']]);
        $item = $this->model($kind)::lookup($id);
        $name = trim($data['name']);
        $this->assertNameAllowed($kind, $name, $item->id, $item->id);

        $item->name = $name;
        if ($kind === 'animals') {
            if (! empty($data['blurb'])) {
                $item->blurb = $data['blurb'];
            }
            // `image` dikirim: data URL → ganti gambar; null/kosong → hapus gambar. Tidak dikirim → tetap.
            if ($request->has('image')) {
                if (Images::isLocal($data['image'] ?? null)) {
                    $item->image = $data['image'];
                } elseif (empty($data['image'])) {
                    $item->image = '';
                }
            }
        }
        $item->save();
        $this->audit->record($request->user(), "Mengubah {$this->label($kind)} \"{$name}\"");

        return ApiResponse::ok($item->toArray(), 'Data disimpan');
    }

    /** Menonaktifkan boleh disertai `moveTo` untuk memindahkan produk yang memakai item ini. */
    public function setStatus(Request $request, string $kind, string $id): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:aktif,nonaktif'], 'moveTo' => ['nullable', 'string', 'max:60']]);
        $m = $this->model($kind);
        $item = $m::lookup($id);
        $field = $kind === 'animals' ? 'animal' : 'category';

        if ($data['status'] === 'nonaktif') {
            $inUse = Product::query()->where($field, $item->id)->count();
            if ($inUse && empty($data['moveTo'])) {
                throw new ApiException("Masih ada {$inUse} produk yang memakai {$this->label($kind)} ini. Pilih tujuan pemindahan produk.");
            }
            if (! empty($data['moveTo'])) {
                $target = $m::maybe($data['moveTo']);
                if (! $target || $target->status !== 'aktif' || $target->id === $item->id) {
                    throw new ApiException('Tujuan pemindahan tidak valid.');
                }
                Product::query()->where($field, $item->id)->update([$field => $target->id]);
            }
        }
        $item->status = $data['status'];
        $item->save();
        $this->audit->record($request->user(), ucfirst($this->label($kind))." \"{$item->name}\": {$data['status']}");

        return ApiResponse::ok($item->toArray(), 'Status diperbarui');
    }

    private function assertNameAllowed(string $kind, string $name, string $slug, ?string $exceptId): void
    {
        if ($kind === 'animals' && preg_match('/anjing/i', $name)) {
            throw new ApiException('Kebijakan toko: jenis hewan anjing tidak tersedia.');
        }
        $m = $this->model($kind);
        $dupName = $m::query()->where('name', 'like', str_replace(['%', '_'], '', $name))->get()
            ->contains(fn ($x) => mb_strtolower($x->name) === mb_strtolower($name) && $x->id !== $exceptId);
        if ($dupName) {
            throw new ApiException('Nama sudah digunakan.');
        }
        if ($exceptId === null && $m::maybe($slug)) {
            throw new ApiException('Slug sudah digunakan.');
        }
    }
}
