<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\ShippingConfig;
use App\Models\Shop;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** PUT /settings · PUT /shipping-config (admin) · PUT /shops/{id} (pemilik/staf berhak "toko" atau admin) */
class SettingsController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function updateSettings(Request $request): JsonResponse
    {
        $d = $request->validate([
            'maintenance' => ['sometimes', 'boolean'],
            'freeShipMin' => ['sometimes', 'integer', 'min:0', 'max:1000000000'],
            'banner' => ['sometimes', 'string', 'max:200'],
            'serviceFee' => ['sometimes', 'array'],
            'serviceFee.email' => ['required_with:serviceFee', 'integer', 'min:0', 'max:10000000'],
            'serviceFee.password' => ['required_with:serviceFee', 'integer', 'min:0', 'max:10000000'],
        ]);
        $s = Setting::site();
        $s->fill($d)->save();
        $this->audit->record($request->user(), 'Memperbarui pengaturan website');

        return ApiResponse::ok($s->only(['maintenance', 'freeShipMin', 'banner', 'serviceFee']), 'Pengaturan disimpan');
    }

    public function updateShipping(Request $request): JsonResponse
    {
        $d = $request->validate([
            'store.lat' => ['required', 'numeric', 'between:-90,90'],
            'store.lng' => ['required', 'numeric', 'between:-180,180'],
            'roadFactor' => ['required', 'numeric', 'min:1', 'max:3'],
            'volumetricDivisor' => ['required', 'integer', 'min:1000', 'max:10000'],
            'maxKgPerPackage' => ['required', 'integer', 'min:1', 'max:1000'],
            'extraPackageFee' => ['required', 'integer', 'min:0', 'max:10000000'],
            'sameDayCutoff' => ['required', 'integer', 'between:0,23'],
            'methods' => ['required', 'array', 'min:1'],
            'methods.*.id' => ['required', 'string', 'max:40'],
            'methods.*.name' => ['required', 'string', 'max:80'],
            'methods.*.zones' => ['required', 'array'],
            'methods.*.base' => ['required', 'numeric', 'min:0'],
            'methods.*.perKm' => ['required', 'numeric', 'min:0'],
            'methods.*.perKg' => ['required', 'numeric', 'min:0'],
            'methods.*.freeDistance' => ['required', 'numeric', 'min:0'],
            'methods.*.min' => ['required', 'numeric', 'min:0'],
            'methods.*.max' => ['required', 'numeric', 'min:0'],
            'districts' => ['required', 'array', 'min:1'],
            'districts.*.name' => ['required', 'string', 'max:60'],
            'districts.*.city' => ['required', 'string', 'max:60'],
            'districts.*.zone' => ['required', 'string', 'max:30'],
            'districts.*.lat' => ['required', 'numeric'],
            'districts.*.lng' => ['required', 'numeric'],
        ]);
        foreach ($d['methods'] as $m) {
            if ($m['max'] < $m['min']) {
                throw new ApiException("Tarif maksimum {$m['name']} tidak boleh lebih kecil dari minimum.");
            }
        }
        // Field tambahan pada metode/kecamatan (mis. `sameday`, `eta`) ikut dipertahankan dari input admin.
        $cfg = ShippingConfig::current();
        $cfg->fill(array_merge($d, ['methods' => $request->input('methods'), 'districts' => $request->input('districts')]))->save();
        $this->audit->record($request->user(), 'Memperbarui konfigurasi ongkir');

        return ApiResponse::ok($cfg->fresh()->toArray(), 'Konfigurasi ongkir disimpan');
    }

    public function updateShop(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $shop = Shop::lookup($id);
        if ($user->isSeller() && (! $user->hasPerm('toko') || (int) $user->shopId !== $shop->id)) {
            throw ApiException::forbidden();
        }
        $url = ['nullable', 'string', 'max:200', 'regex:/^(https?:\/\/.+)?$/i'];
        $d = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:80'],
            'description' => ['nullable', 'string', 'max:600'],
            'address' => ['required', 'string', 'max:200'],
            'phone' => ['nullable', 'string', 'max:30'],
            'wa' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:120'],
            'hours' => ['nullable', 'string', 'max:120'],
            'instagram' => $url, 'tiktok' => $url, 'facebook' => $url,
        ]);
        foreach (['description', 'phone', 'wa', 'email', 'hours', 'instagram', 'tiktok', 'facebook'] as $f) {
            $d[$f] = $d[$f] ?? '';
        }
        $shop->fill($d)->save();
        $this->audit->record($user, 'Memperbarui profil toko');

        return ApiResponse::ok($shop->toArray(), 'Profil toko disimpan');
    }
}
