<?php

// Frontend (Vite) berjalan di origin berbeda dari API, sehingga CORS harus diizinkan.
// Ubah CORS_ALLOWED_ORIGINS di .env (pisahkan dengan koma) bila origin frontend berbeda.

return [

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',', (string) env('CORS_ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173'))))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // Autentikasi memakai header Authorization: Bearer (bukan cookie).
    'supports_credentials' => false,

];
