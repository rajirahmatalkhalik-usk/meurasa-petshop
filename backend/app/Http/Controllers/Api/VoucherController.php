<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\VoucherRequest;
use App\Models\Voucher;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Voucher (admin): GET /vouchers (cari+paginasi) · POST /vouchers · PUT /vouchers/{id}. Validasi pemakaian terjadi saat pesanan dibuat. */
class VoucherController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    public function index(Request $request): JsonResponse
    {
        $q = Voucher::query()->orderBy('_id', 'desc');
        if ($term = trim((string) $request->query('q', ''))) {
            $q->where('code', 'like', $this->likeTerm($term));
        }
        if ($request->filled('active')) {
            $q->where('active', $request->boolean('active'));
        }

        return $this->paginated($q, $request);
    }

    public function store(VoucherRequest $request): JsonResponse
    {
        $data = $this->payload($request);
        if (Voucher::query()->where('code', $data['code'])->exists()) {
            throw new ApiException('Kode voucher sudah digunakan.');
        }
        $v = Voucher::create($data + ['used' => 0]);
        $this->audit->record($request->user(), "Membuat voucher {$v->code}");

        return ApiResponse::created($v->toArray(), 'Voucher disimpan');
    }

    public function update(VoucherRequest $request, int $id): JsonResponse
    {
        $v = Voucher::lookup($id);
        $data = $this->payload($request);
        if (Voucher::query()->where('code', $data['code'])->where('_id', '!=', $v->id)->exists()) {
            throw new ApiException('Kode voucher sudah digunakan.');
        }
        $v->fill($data);
        foreach (['maxDiscount', 'limit'] as $opt) {
            if (! array_key_exists($opt, $data)) {
                $v->offsetUnset($opt);
            }
        }
        $v->save();
        $this->audit->record($request->user(), "Memperbarui voucher {$v->code}");

        return ApiResponse::ok($v->fresh()->toArray(), 'Voucher disimpan');
    }

    private function payload(VoucherRequest $request): array
    {
        $v = $request->validated();
        $d = [
            'code' => strtoupper($v['code']), 'type' => $v['type'], 'value' => (int) $v['value'], 'minSpend' => (int) $v['minSpend'],
            'start' => $v['start'], 'end' => $v['end'], 'active' => (bool) $v['active'], 'desc' => trim((string) ($v['desc'] ?? '')),
        ];
        if (! empty($v['maxDiscount'])) {
            $d['maxDiscount'] = (int) $v['maxDiscount'];
        }
        if (! empty($v['limit'])) {
            $d['limit'] = (int) $v['limit'];
        }

        return $d;
    }
}
