<?php

namespace App\Modules\Sinkronisasi\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Sinkronisasi\Actions\ProsesPushAction;
use App\Modules\Sinkronisasi\Actions\SusunDataPullAction;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** AP-09: Sinkronisasi offline Android. */
class SinkronisasiController extends Controller
{
    public const MAKS_ITEM_PUSH = 200;

    public function pull(Request $request, SusunDataPullAction $susun): JsonResponse
    {
        $data = $request->validate(['cursor' => ['sometimes', 'nullable', 'date']]);
        $cursor = isset($data['cursor']) ? CarbonImmutable::parse($data['cursor'])->utc() : null;

        return ApiResponse::data($susun($request->user()->petugas, $cursor, $request));
    }

    public function push(Request $request, ProsesPushAction $proses): JsonResponse
    {
        $payload = $request->validate([
            'batch_id' => ['required', 'uuid'],
            'dikirim_at_perangkat' => ['sometimes', 'date'],
            'items' => ['present', 'array', 'max:'.self::MAKS_ITEM_PUSH],
            'items.*.jenis' => ['required', Rule::in(['pencatatan', 'absensi'])],
            'items.*.id' => ['required', 'uuid', 'distinct'],
            'items.*.versi' => ['sometimes', 'integer', 'min:1'],
            'items.*.data' => ['required', 'array'],
        ]);

        return ApiResponse::data($proses($payload, $request->user()->petugas, $request->attributes->get('perangkat'), $request));
    }
}
