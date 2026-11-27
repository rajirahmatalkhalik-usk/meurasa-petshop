<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\Admin\LogController;
use App\Http\Controllers\Api\Admin\StaffController;
use App\Http\Controllers\Api\Admin\UserAdminController;
use App\Http\Controllers\Api\AddressController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BootstrapController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogRequestController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\MasterDataController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\StatsController;
use App\Http\Controllers\Api\TicketController;
use App\Http\Controllers\Api\VoucherController;
use Illuminate\Support\Facades\Route;

/*
 | REST API Meurasa Pet Shop — semua rute berawalan /api. Format respons: lihat App\Support\ApiResponse.
 | Middleware: auth.token (wajib login) · auth.optional (login opsional) · role:… · perm:… (hak akses staf)
 */

Route::middleware('throttle:240,1')->group(function () {
    // Webhook Midtrans: publik (tanpa token), diamankan dengan verifikasi tanda tangan SHA-512.
    Route::post('payments/midtrans/notification', [PaymentController::class, 'notification']);


    Route::get('health', HealthController::class);

    // ---- Autentikasi ----
    Route::post('auth/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    // ---- Publik (login opsional) ----
    Route::middleware('auth.optional')->group(function () {
        Route::get('bootstrap', BootstrapController::class);
        Route::get('products', [ProductController::class, 'index']);
        Route::get('products/{id}', [ProductController::class, 'show'])->whereNumber('id');
        Route::get('reviews', [ReviewController::class, 'index']);
        Route::post('tickets', [TicketController::class, 'store'])->middleware('throttle:10,1');
        Route::get('{kind}', [MasterDataController::class, 'index'])->whereIn('kind', ['categories', 'animals']);
    });

    // ---- Wajib login (semua peran) ----
    Route::middleware('auth.token')->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('auth/me', [AuthController::class, 'me']);

        Route::patch('me', [AccountController::class, 'update']);
        Route::patch('me/password', [AccountController::class, 'changePassword'])->middleware('throttle:10,1');
        Route::put('me/notification-preferences', [AccountController::class, 'notificationPreferences']);
        Route::get('me/notifications', [AccountController::class, 'notifications']);
        Route::post('me/notifications/read', [AccountController::class, 'markNotificationsRead']);

        Route::get('tickets', [TicketController::class, 'index']);
        Route::post('tickets/{id}/messages', [TicketController::class, 'reply']);

        Route::get('orders', [OrderController::class, 'index']);
        Route::get('orders/{id}', [OrderController::class, 'show']);
        Route::patch('orders/{id}/status', [OrderController::class, 'status']);

        // ---- Pembeli ----
        Route::middleware('role:pembeli')->group(function () {
            Route::get('me/addresses', [AddressController::class, 'index']);
            Route::post('me/addresses', [AddressController::class, 'store']);
            Route::put('me/addresses/{id}', [AddressController::class, 'update'])->whereNumber('id');
            Route::delete('me/addresses/{id}', [AddressController::class, 'destroy'])->whereNumber('id');

            Route::post('cart/items', [CartController::class, 'add']);
            Route::patch('cart/items/{productId}', [CartController::class, 'update'])->whereNumber('productId');
            Route::delete('cart/items/{productId}', [CartController::class, 'remove'])->whereNumber('productId');
            Route::patch('cart/select', [CartController::class, 'select']);
            Route::post('cart/merge', [CartController::class, 'merge']);
            Route::post('wishlist/{productId}/toggle', [CartController::class, 'toggleWishlist'])->whereNumber('productId');

            Route::post('orders', [OrderController::class, 'store']);
            Route::post('reviews', [ReviewController::class, 'store']);
        });
        Route::post('orders/{id}/pay', [OrderController::class, 'pay']);
        Route::post('orders/{id}/payment', [PaymentController::class, 'create'])->middleware('throttle:20,1');
        Route::post('orders/{id}/payment-sync', [PaymentController::class, 'sync'])->middleware('throttle:30,1');

        // ---- Penjual & admin ----
        Route::middleware('role:penjual,admin')->group(function () {
            Route::get('stats/sales', [StatsController::class, 'sales']);

            Route::middleware('perm:produk')->group(function () {
                Route::post('products', [ProductController::class, 'store']);
                Route::put('products/{id}', [ProductController::class, 'update'])->whereNumber('id');
                Route::delete('products/{id}', [ProductController::class, 'destroy'])->whereNumber('id');
                Route::patch('products/{id}/stock', [ProductController::class, 'updateStock'])->whereNumber('id');
                Route::post('{kind}-requests', [CatalogRequestController::class, 'store'])->whereIn('kind', ['category', 'animal']);
            });
            Route::middleware('perm:ulasan')->group(function () {
                Route::patch('reviews/{id}/moderation', [ReviewController::class, 'moderate'])->whereNumber('id');
                Route::post('reviews/{id}/replies', [ReviewController::class, 'reply'])->whereNumber('id');
            });
            Route::put('shops/{id}', [SettingsController::class, 'updateShop'])->whereNumber('id'); // hak "toko" dicek di controller
        });

        // ---- Admin ----
        Route::middleware('role:admin')->prefix('')->group(function () {
            Route::post('{kind}', [MasterDataController::class, 'store'])->whereIn('kind', ['categories', 'animals']);
            Route::put('{kind}/{id}', [MasterDataController::class, 'update'])->whereIn('kind', ['categories', 'animals']);
            Route::patch('{kind}/{id}/status', [MasterDataController::class, 'setStatus'])->whereIn('kind', ['categories', 'animals']);
            Route::patch('{kind}-requests/{id}/review', [CatalogRequestController::class, 'review'])->whereIn('kind', ['category', 'animal'])->whereNumber('id');

            Route::get('vouchers', [VoucherController::class, 'index']);
            Route::post('vouchers', [VoucherController::class, 'store']);
            Route::put('vouchers/{id}', [VoucherController::class, 'update'])->whereNumber('id');

            Route::put('settings', [SettingsController::class, 'updateSettings']);
            Route::put('shipping-config', [SettingsController::class, 'updateShipping']);

            Route::patch('tickets/{id}/status', [TicketController::class, 'setStatus']);

            Route::get('admin/users', [UserAdminController::class, 'index']);
            Route::patch('admin/users/{id}/status', [UserAdminController::class, 'setStatus'])->whereNumber('id');
            Route::post('admin/users/{id}/change-email', [UserAdminController::class, 'changeEmail'])->whereNumber('id');
            Route::post('admin/users/{id}/reset-password', [UserAdminController::class, 'resetPassword'])->whereNumber('id');
            Route::patch('admin/account-requests/{id}/fee-status', [UserAdminController::class, 'setFeeStatus'])->whereNumber('id');
            Route::get('admin/logs', [LogController::class, 'index']);

            Route::post('shops/{shop}/staff', [StaffController::class, 'store'])->whereNumber('shop');
            Route::put('staff/{id}', [StaffController::class, 'update'])->whereNumber('id');
            Route::delete('staff/{id}', [StaffController::class, 'destroy'])->whereNumber('id');
            Route::post('shops/{shop}/transfer-ownership', [StaffController::class, 'transferOwnership'])->whereNumber('shop');
        });
    });
});
