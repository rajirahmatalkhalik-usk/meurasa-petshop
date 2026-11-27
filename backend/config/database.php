<?php

/*
 | Seluruh data aplikasi disimpan di MongoDB (bukan MySQL/SQLite).
 | Koneksi diatur lewat .env: DB_HOST, DB_PORT, DB_DATABASE (opsional DB_USERNAME, DB_PASSWORD, DB_AUTH_SOURCE).
 | Jika memakai MongoDB Atlas / replica set, isi DB_URI (mis. mongodb+srv://...) — nilainya menggantikan host/port.
 */

return [

    'default' => env('DB_CONNECTION', 'mongodb'),

    'connections' => [

        'mongodb' => [
            'driver' => 'mongodb',
            'dsn' => env('DB_URI') ?: null,
            'host' => env('DB_HOST', '127.0.0.1'),
            'port' => (int) env('DB_PORT', 27017),
            'database' => env('DB_DATABASE', 'meurasa_petshop'),
            'username' => env('DB_USERNAME') ?: null,
            'password' => env('DB_PASSWORD') ?: null,
            'options' => array_filter([
                'appname' => 'meurasa-petshop',
                'authSource' => env('DB_AUTH_SOURCE') ?: null,
                'serverSelectionTimeoutMS' => (int) env('DB_TIMEOUT_MS', 5000),
            ]),
        ],

    ],

    // Tidak ada migrasi SQL: MongoDB tidak memakai skema tabel.
    'migrations' => [
        'table' => 'migrations',
        'update_date_on_publish' => true,
    ],

];
