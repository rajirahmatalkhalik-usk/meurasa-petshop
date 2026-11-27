<?php

namespace App\Http\Controllers\Api;

use App\Support\Images;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Animal;
use App\Models\AnimalRequest;
use App\Models\CatRequest;
use App\Models\Category;
use App\Services\AuditLogger;
use App\Services\Notifier;
use App\Support\ApiResponse;
use App\Support\Clock;
use App\Support\Domain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Permintaan kategori/jenis hewan baru dari penjual, diputuskan admin. Rute memberi `kind` = category | animal.
 * POST /{kind}-requests (penjual) · PATCH /{kind}-requests/{id}/review (admin)
 */
class CatalogRequestController extends Controller
{
    public function __construct(private readonly AuditLogger $audit, private readonly Notifier $notifier) {}

    public function store(Request $request, string $kind): JsonResponse
    {
        $animal = $kind === 'animal';
        $rules = ['name' => ['required', 'string', 'min:3', 'max:60'], 'reason' => ['required', 'string', 'min:10', 'max:500'],
            'examples' => ['required', 'string', 'max:300'], 'image' => ['nullable', 'string', 'max:700000']];
        $rules += $animal
            ? ['altNames' => ['nullable', 'string', 'max:120'], 'description' => ['required', 'string', 'min:10', 'max:500']]
            : ['animal' => ['nullable', 'string', 'max:60'], 'note' => ['nullable', 'string', 'max:300'], 'description' => ['nullable', 'string', 'max:500']];
        $data = $request->validate($rules);
        $data['name'] = trim($data['name']);
        $slug = Domain::slugify($data['name']);

        $masterModel = $animal ? Animal::class : Category::class;
        $reqModel = $animal ? AnimalRequest::class : CatRequest::class;
        if ($animal && preg_match('/anjing/i', $data['name'].' '.($data['altNames'] ?? ''))) {
            throw new ApiException('Kebijakan toko: jenis hewan anjing tidak tersedia.');
        }
        if ($masterModel::maybe($slug) || $masterModel::query()->get()->contains(fn ($x) => mb_strtolower($x->name) === mb_strtolower($data['name']))) {
            throw new ApiException($animal ? 'Jenis hewan ini sudah terdaftar.' : 'Kategori ini sudah tersedia.');
        }
        $pending = $reqModel::query()->whereIn('status', ['menunggu', 'ditinjau'])->get()->contains(fn ($x) => Domain::slugify($x->name) === $slug);
        if ($pending) {
            throw new ApiException('Permintaan serupa sedang diproses admin.');
        }

        $item = $reqModel::create(array_filter($data, fn ($v) => $v !== null && $v !== '') + [
            'sellerId' => $request->user()->id, 'status' => 'menunggu', 'createdAt' => Clock::iso(),
        ]);
        $this->audit->record($request->user(), 'Mengajukan '.($animal ? 'jenis hewan' : 'kategori')." \"{$data['name']}\"");

        return ApiResponse::created($item->toArray(), 'Permintaan dikirim ke admin');
    }

    public function review(Request $request, string $kind, int $id): JsonResponse
    {
        $animal = $kind === 'animal';
        $data = $request->validate(['status' => ['required', 'in:ditinjau,disetujui,ditolak'], 'note' => ['nullable', 'string', 'max:300']]);
        $r = ($animal ? AnimalRequest::class : CatRequest::class)::lookup($id);
        if (in_array($r->status, ['disetujui', 'ditolak'], true)) {
            throw new ApiException('Permintaan ini sudah diputuskan.');
        }
        $slug = Domain::slugify($r->name);
        $master = $animal ? Animal::class : Category::class;

        if ($data['status'] === 'disetujui') {
            if ($animal && preg_match('/anjing/i', $r->name)) {
                throw new ApiException('Kebijakan toko: jenis hewan anjing tidak tersedia.');
            }
            if ($master::maybe($slug) || $master::query()->get()->contains(fn ($x) => mb_strtolower($x->name) === mb_strtolower($r->name))) {
                throw new ApiException(($animal ? 'Jenis hewan' : 'Kategori').' dengan nama/slug ini sudah ada. Tolak permintaan ini.');
            }
            $master::create($animal
                ? ['_id' => $slug, 'name' => $r->name, 'image' => Images::one($r->image), 'blurb' => trim(explode(',', (string) $r->examples)[0]) ?: 'Perlengkapan', 'status' => 'aktif']
                : ['_id' => $slug, 'name' => $r->name, 'status' => 'aktif']);
        }
        $r->status = $data['status'];
        if (isset($data['note'])) {
            $r->adminNote = $data['note'];
        }
        $r->save();

        $label = $animal ? 'jenis hewan' : 'kategori';
        $suffix = ! empty($data['note']) ? " — {$data['note']}" : '';
        $this->notifier->send($r->sellerId, 'admin', "Permintaan {$label} \"{$r->name}\": {$data['status']}{$suffix}.");
        $this->audit->record($request->user(), "Permintaan {$label} \"{$r->name}\": {$data['status']}{$suffix}");

        return ApiResponse::ok($r->toArray(), "Permintaan {$data['status']}");
    }
}
