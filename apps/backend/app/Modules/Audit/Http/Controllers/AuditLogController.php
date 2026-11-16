<?php

namespace App\Modules\Audit\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Audit\Http\Resources\AuditLogResource;
use App\Modules\Audit\Models\AuditLog;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** WA-13: Audit log (hanya baca). */
class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate([
            'aksi' => ['sometimes', 'string', 'max:60'],
            'entitas' => ['sometimes', 'string', 'max:60'],
            'entitas_id' => ['sometimes', 'string', 'max:64'],
            'user_id' => ['sometimes', 'uuid'],
            'dari' => ['sometimes', 'date_format:Y-m-d'],
            'sampai' => ['sometimes', 'date_format:Y-m-d', 'after_or_equal:dari'],
        ]);

        $data = AuditLog::query()
            ->with('pelaku')
            ->when($filter['aksi'] ?? null, fn ($q, $v) => $q->where('aksi', 'like', $v.'%'))
            ->when($filter['entitas'] ?? null, fn ($q, $v) => $q->where('entitas', $v))
            ->when($filter['entitas_id'] ?? null, fn ($q, $v) => $q->where('entitas_id', $v))
            ->when($filter['user_id'] ?? null, fn ($q, $v) => $q->where('user_id', $v))
            ->when($filter['dari'] ?? null, fn ($q, $v) => $q->where('created_at', '>=',
                CarbonImmutable::parse($v, WaktuServer::zona())->startOfDay()->utc()))
            ->when($filter['sampai'] ?? null, fn ($q, $v) => $q->where('created_at', '<',
                CarbonImmutable::parse($v, WaktuServer::zona())->addDay()->startOfDay()->utc()))
            ->orderByDesc('id')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, AuditLogResource::class);
    }
}
