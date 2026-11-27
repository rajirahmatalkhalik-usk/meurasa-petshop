<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AddressRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'label' => ['required', 'string', 'max:30'],
            'recipient' => ['required', 'string', 'max:80'],
            'phone' => ['required', 'string', 'regex:/^[\d\s+-]{9,16}$/'],
            'street' => ['required', 'string', 'max:200'],
            'district' => ['required', 'string', 'max:60'],
            'city' => ['required', 'in:Banda Aceh,Aceh Besar'],
            'postal' => ['required', 'regex:/^\d{5}$/'],
            'primary' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex' => 'Nomor telepon tidak valid.',
            'postal.regex' => 'Kode pos harus 5 digit.',
        ];
    }
}
