<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class VoucherRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $persen = $this->input('type') === 'persen';

        return [
            'code' => ['required', 'string', 'min:3', 'max:20', 'regex:/^[A-Za-z0-9]+$/'],
            'type' => ['required', 'in:nominal,persen'],
            'value' => ['required', 'integer', 'min:1', $persen ? 'max:100' : 'max:100000000'],
            'minSpend' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'maxDiscount' => ['nullable', 'integer', 'min:0', 'max:1000000000'],
            'start' => ['required', 'date_format:Y-m-d'],
            'end' => ['required', 'date_format:Y-m-d', 'after_or_equal:start'],
            'active' => ['required', 'boolean'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:10000000'],
            'desc' => ['nullable', 'string', 'max:200'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.regex' => 'Kode voucher hanya boleh huruf dan angka.',
            'end.after_or_equal' => 'Tanggal berakhir tidak boleh sebelum tanggal mulai.',
        ];
    }
}
