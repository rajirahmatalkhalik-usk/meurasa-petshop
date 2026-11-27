<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** GET /admin/logs — log aktivitas (admin), cari ?q=, filter ?ref=user:5, paginasi. */
class LogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = AuditLog::query()->orderBy('at', 'desc')->orderBy('_id', 'desc');
        if ($term = trim((string) $request->query('q', ''))) {
            $like = $this->likeTerm($term);
            $q->where(fn ($w) => $w->where('action', 'like', $like)->orWhere('actor', 'like', $like));
        }
        if ($ref = $request->query('ref')) {
            $q->where('ref', (string) $ref);
        }

        return $this->paginated($q, $request, null, 50);
    }
}
