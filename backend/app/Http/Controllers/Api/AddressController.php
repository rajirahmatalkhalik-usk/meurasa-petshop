<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\AddressRequest;
use App\Models\Address;
use App\Models\Order;
use App\Models\ShippingConfig;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Buku alamat pembeli: GET/POST /me/addresses · PUT/DELETE /me/addresses/{id} */
class AddressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return ApiResponse::ok(Address::query()->where('userId', $request->user()->id)->orderBy('_id')->get()->map->toArray()->values()->all());
    }

    public function store(AddressRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $this->payload($request);
        $first = ! Address::query()->where('userId', $user->id)->exists();
        $primary = $first || (bool) ($data['primary'] ?? false);
        if ($primary) {
            Address::query()->where('userId', $user->id)->update(['primary' => false]);
        }
        $a = Address::create($data + ['userId' => $user->id, 'primary' => $primary]);

        return ApiResponse::created($a->toArray(), 'Alamat disimpan');
    }

    public function update(AddressRequest $request, int $id): JsonResponse
    {
        $a = $this->mine($request, $id);
        $data = $this->payload($request);
        if (! empty($data['primary'])) {
            Address::query()->where('userId', $a->userId)->where('_id', '!=', $a->id)->update(['primary' => false]);
        }
        $a->fill($data + ['primary' => (bool) ($data['primary'] ?? false)])->save();

        return ApiResponse::ok($a->toArray(), 'Alamat disimpan');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $a = $this->mine($request, $id);
        if (Order::query()->where('addressId', $a->id)->exists()) {
            throw ApiException::conflict('Alamat ini dipakai pada pesanan Anda sehingga tidak dapat dihapus. Ubah isinya bila perlu.');
        }
        $wasPrimary = (bool) $a->primary;
        $a->delete();
        if ($wasPrimary && ($next = Address::query()->where('userId', $request->user()->id)->orderBy('_id')->first())) {
            $next->primary = true;
            $next->save();
        }

        return ApiResponse::ok(null, 'Alamat dihapus');
    }

    private function mine(Request $request, int $id): Address
    {
        $a = Address::lookup($id);
        if ($a->userId !== $request->user()->id) {
            throw ApiException::notFound();
        }

        return $a;
    }

    private function payload(AddressRequest $request): array
    {
        $d = $request->validated();
        // Kecamatan harus terdaftar di konfigurasi ongkir dan sesuai kotanya.
        $ok = collect(ShippingConfig::current()->districts)->contains(fn ($x) => $x['name'] === $d['district'] && $x['city'] === $d['city']);
        if (! $ok) {
            throw new ApiException('Kecamatan tidak valid untuk kota yang dipilih.');
        }

        return [
            'label' => trim($d['label']), 'recipient' => trim($d['recipient']), 'phone' => $d['phone'], 'street' => trim($d['street']),
            'district' => $d['district'], 'city' => $d['city'], 'postal' => $d['postal'], 'primary' => (bool) ($d['primary'] ?? false),
        ];
    }
}
