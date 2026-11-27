<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'productId' => ['required', 'integer'],
            'orderId' => ['required', 'string', 'max:30'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'text' => ['required', 'string', 'min:10', 'max:500'],
            'aspects' => ['nullable', 'array'],
            'aspects.kualitas' => ['nullable', 'integer', 'between:0,5'],
            'aspects.kondisi' => ['nullable', 'integer', 'between:0,5'],
            'aspects.sesuai' => ['nullable', 'integer', 'between:0,5'],
            'aspects.kemasan' => ['nullable', 'integer', 'between:0,5'],
            'images' => ['nullable', 'array', 'max:3'],
            'images.*' => ['string', 'max:700000'],
        ];
    }

    public function messages(): array
    {
        return [
            'text.min' => 'Komentar minimal 10 karakter.',
            'text.max' => 'Komentar maksimal 500 karakter.',
            'images.max' => 'Maksimal 3 foto per ulasan.',
        ];
    }
}
