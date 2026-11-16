<?php

namespace App\Modules\Pengguna\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Pengguna\Http\Resources\PerangkatResource;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Pengguna\Models\Petugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** WA-04: Melihat & mencabut perangkat petugas (A-61, R-21). */
class PerangkatController extends Controller
{
    public function index(Petugas $petugas): JsonResponse
    {
        $perangkat = Perangkat::query()
            ->where('user_id', $petugas->user_id)
            ->orderByRaw('dicabut_at IS NOT NULL')
            ->latest('updated_at')
            ->get();

        return ApiResponse::data(PerangkatResource::collection($perangkat));
    }

    public function cabut(Request $request, Perangkat $perangkat): JsonResponse
    {
        if ($perangkat->dicabut_at === null) {
            $perangkat->cabut($request->user());
            AuditLogger::catat('perangkat.cabut', $perangkat, null, ['device_id' => $perangkat->device_id, 'user_id' => $perangkat->user_id]);
        }

        return ApiResponse::data(new PerangkatResource($perangkat));
    }
}
