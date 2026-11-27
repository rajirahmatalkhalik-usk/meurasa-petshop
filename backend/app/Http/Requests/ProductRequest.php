<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Validasi tambah/ubah produk (aturan sama dengan formulir produk di dashboard). */
class ProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:4', 'max:150'],
            'brand' => ['nullable', 'string', 'max:80'],
            'sku' => ['required', 'string', 'max:40'],
            'animal' => ['required', 'string', 'max:60'],
            'category' => ['required', 'string', 'max:60'],
            'price' => ['required', 'integer', 'min:1000', 'max:1000000000'],
            'compareAt' => ['nullable', 'integer', 'min:1000', 'max:1000000000'],
            'stock' => ['required', 'integer', 'min:0', 'max:1000000'],
            'weight' => ['nullable', 'string', 'max:40'],
            'size' => ['nullable', 'string', 'max:60'],
            'ship' => ['required', 'array'],
            'ship.grams' => ['required', 'integer', 'min:1', 'max:50000'],
            'ship.l' => ['required', 'integer', 'min:1', 'max:200'],
            'ship.w' => ['required', 'integer', 'min:1', 'max:200'],
            'ship.h' => ['required', 'integer', 'min:1', 'max:200'],
            'ship.simulated' => ['required', 'boolean'],
            'colorVariants' => ['nullable', 'boolean'],
            'images' => ['nullable', 'array', 'max:8'],
            // Gambar disimpan sebagai ID/URL/data-URL hasil kompresi; batasi ukuran agar dokumen tetap kecil.
            'images.*' => ['string', 'max:700000'],
            'description' => ['nullable', 'string', 'max:3000'],
            'status' => ['required', 'in:aktif,draf'],
        ];
    }

    protected function withValidator($validator): void
    {
        $validator->after(function ($v): void {
            if (! trim((string) $this->input('weight')) && ! trim((string) $this->input('size'))) {
                $v->errors()->add('weight', 'Isi berat/isi atau ukuran.');
            }
            $compare = $this->input('compareAt');
            if ($compare !== null && $compare !== '' && (int) $compare <= (int) $this->input('price')) {
                $v->errors()->add('compareAt', 'Harga coret harus lebih tinggi dari harga jual.');
            }
        });
    }
}
