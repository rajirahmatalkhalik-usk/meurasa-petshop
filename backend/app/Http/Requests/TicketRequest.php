<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TicketRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:3', 'max:80'],
            'contact' => ['required', 'string', 'max:120', function ($attribute, $value, $fail): void {
                if (! preg_match('/^\S+@\S+\.\S+$/', $value) && ! preg_match('/^[\d\s+-]{9,16}$/', $value)) {
                    $fail('Isi email atau nomor telepon yang valid.');
                }
            }],
            'category' => ['required', Rule::in(config('meurasa.ticket_categories'))],
            'orderId' => ['nullable', 'string', 'regex:/^MRS-\d{6}-\d{4}$/'],
            'subject' => ['required', 'string', 'min:5', 'max:150'],
            'message' => ['required', 'string', 'min:15', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'orderId.regex' => 'Format nomor pesanan: MRS-YYMMDD-0000.',
            'message.min' => 'Pesan minimal 15 karakter.',
            'message.max' => 'Pesan maksimal 1.000 karakter.',
        ];
    }
}
