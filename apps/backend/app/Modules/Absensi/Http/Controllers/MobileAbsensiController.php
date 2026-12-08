<?php

namespace App\Modules\Absensi\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Absensi\Actions\CatatAbsensiAction;
use App\Modules\Absensi\Enums\SumberAbsensi;
use App\Modules\Absensi\Http\Resources\AbsensiResource;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** AP-03: Absen masuk/pulang ONLINE — waktu resmi dari server (K-30). Offline lewat sync push. */
class MobileAbsensiController extends Controller
{
    public function masuk(Request $request, CatatAbsensiAction $catat): JsonResponse
    {
        return $this->catat($request, $catat, CatatAbsensiAction::MASUK);
    }

    public function pulang(Request $request, CatatAbsensiAction $catat): JsonResponse
    {
        return $this->catat($request, $catat, CatatAbsensiAction::PULANG);
    }

    private function catat(Request $request, CatatAbsensiAction $catat, string $aksi): JsonResponse
    {
        $data = $request->validate([
            'id' => ['sometimes', 'nullable', 'uuid'],
            'jadwal_id' => ['required', 'uuid'],
            'waktu_perangkat' => ['sometimes', 'nullable', 'date'],
            // mode_regu=1 dikirim aplikasi petugas versi baru: absen pulang digerbang penyelesaian regu.
            'mode_regu' => ['sometimes', 'boolean'],
        ]);

        $r = $catat(
            $aksi,
            $data['jadwal_id'],
            $request->user()->petugas,
            $request->attributes->get('perangkat'),
            SumberAbsensi::Online,
            isset($data['waktu_perangkat']) ? CarbonImmutable::parse($data['waktu_perangkat'])->utc() : null,
            null,
            $data['id'] ?? null,
            (bool) ($data['mode_regu'] ?? false),
        );

        return ApiResponse::data(new AbsensiResource($r['absensi']), $r['duplikat'] ? 200 : 201);
    }
}
