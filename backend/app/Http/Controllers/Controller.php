<?php

namespace App\Http\Controllers;

use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

abstract class Controller
{
    /**
     * Paginasi standar: ?page=1&per_page=20 (maks. 100). Mengembalikan data + meta { page, per_page, total, last_page }.
     *
     * @param  \Illuminate\Database\Eloquent\Builder  $query
     * @param  (callable(\Illuminate\Database\Eloquent\Model): array)|null  $map
     */
    protected function paginated($query, Request $request, ?callable $map = null, int $default = 20): JsonResponse
    {
        $per = max(1, min(100, (int) $request->query('per_page', $default)));
        $page = max(1, (int) $request->query('page', 1));
        $total = (clone $query)->count();
        $rows = $query->skip(($page - 1) * $per)->take($per)->get();
        $items = $rows->map(fn ($m) => $map ? $map($m) : $m->toArray())->values()->all();

        return ApiResponse::paginated($items, [
            'page' => $page,
            'per_page' => $per,
            'total' => $total,
            'last_page' => max(1, (int) ceil($total / $per)),
        ]);
    }

    /** Pola pencarian aman untuk operator `like` (menghapus wildcard dari input pengguna). */
    protected function likeTerm(string $q): string
    {
        return '%'.str_replace(['%', '_', '\\'], '', trim($q)).'%';
    }

    /** Parameter daftar: menerima ?x[]=a&x[]=b maupun ?x=a,b. */
    protected function listParam(Request $request, string $key): array
    {
        $v = $request->query($key);
        if ($v === null || $v === '') {
            return [];
        }
        $arr = is_array($v) ? $v : explode(',', (string) $v);

        return array_values(array_filter(array_map('trim', $arr), fn ($x) => $x !== ''));
    }
}
