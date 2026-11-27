<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

/**
 * Format respons JSON yang konsisten:
 *   sukses: { "success": true,  "message": "...", "data": ..., "meta": {...}? }
 *   gagal : { "success": false, "message": "...", "errors": {...}? }
 */
final class ApiResponse
{
    public static function ok(mixed $data = null, ?string $message = null, int $status = 200, array $meta = []): JsonResponse
    {
        $body = ['success' => true, 'message' => $message, 'data' => $data];
        if ($meta) {
            $body['meta'] = $meta;
        }

        return response()->json($body, $status);
    }

    public static function created(mixed $data = null, ?string $message = null): JsonResponse
    {
        return self::ok($data, $message, 201);
    }

    /** @param array{page:int,per_page:int,total:int,last_page:int} $meta */
    public static function paginated(array $items, array $meta): JsonResponse
    {
        return self::ok(array_values($items), null, 200, $meta);
    }

    public static function error(string $message, int $status = 400, array $errors = []): JsonResponse
    {
        $body = ['success' => false, 'message' => $message];
        if ($errors) {
            $body['errors'] = $errors;
        }

        return response()->json($body, $status);
    }
}
