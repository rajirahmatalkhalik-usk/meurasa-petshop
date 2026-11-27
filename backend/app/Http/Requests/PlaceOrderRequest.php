<?php

namespace App\Http\Requests;

use App\Services\MidtransClient;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Harga/ongkir/diskon sengaja tidak diterima dari klien — semuanya dihitung ulang di server. */
class PlaceOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'addressId' => ['required', 'integer'],
            'methodId' => ['required', 'string', 'max:40'],
            'payment' => ['required', 'string', Rule::in($this->allowedPayments())],
            'voucher' => ['nullable', 'string', 'max:20'],
        ];
    }

    public function messages(): array
    {
        return ['payment.in' => 'Metode pembayaran tidak valid atau belum tersedia.'];
    }

    /** @return string[] id kanal yang tersedia + "cod" */
    private function allowedPayments(): array
    {
        return [...array_column(app(MidtransClient::class)->channels(), 'id'), 'cod'];
    }
}
