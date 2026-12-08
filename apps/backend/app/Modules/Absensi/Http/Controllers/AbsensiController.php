<?php

namespace App\Modules\Absensi\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Actions\KonfirmasiAbsensiAction;
use App\Modules\Absensi\Actions\KonfirmasiKehadiranManualAction;
use App\Modules\Absensi\Enums\StatusAbsensi;
use App\Modules\Absensi\Http\Resources\AbsensiResource;
use App\Modules\Absensi\Models\AbsensiPetugas;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** WA-07: Absensi petugas. */
class AbsensiController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate([
            'periode_id' => ['sometimes', 'uuid'],
            'petugas_id' => ['sometimes', 'uuid'],
            'status' => ['sometimes', Rule::enum(StatusAbsensi::class)],
        ]);

        $data = AbsensiPetugas::query()->with(['jadwal.tugas', 'petugas.user', 'peninjau', 'pengonfirmasiManual'])
            ->when($filter['periode_id'] ?? null, fn ($q, $v) => $q->whereHas('jadwal', fn ($q) => $q->where('periode_id', $v)))
            ->when($filter['petugas_id'] ?? null, fn ($q, $v) => $q->where('petugas_id', $v))
            ->when($filter['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->orderByDesc('waktu_masuk')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, AbsensiResource::class);
    }

    public function konfirmasi(Request $request, AbsensiPetugas $absensi, KonfirmasiAbsensiAction $konfirmasi): JsonResponse
    {
        $data = $request->validate([
            'catatan' => ['required', 'string', 'max:500'],
            'waktu_masuk' => ['sometimes', 'nullable', 'date'],
            'waktu_pulang' => ['sometimes', 'nullable', 'date'],
        ]);

        $parse = fn (?string $v) => $v === null ? null : CarbonImmutable::parse($v, WaktuServer::zona())->utc();

        $absensi = $konfirmasi($absensi, $request->user(), $data['catatan'],
            $parse($data['waktu_masuk'] ?? null), $parse($data['waktu_pulang'] ?? null));

        return ApiResponse::data(new AbsensiResource($absensi->load(['jadwal.tugas', 'petugas.user', 'peninjau', 'pengonfirmasiManual'])));
    }

    /**
     * Konfirmasi kehadiran manual (desain 2026-12-08): bendahara/Admin menyatakan petugas
     * hadir walau 0 penarikan malam itu, agar dihitung hadir dan tidak terkena denda.
     */
    public function konfirmasiKehadiran(Request $request, AbsensiPetugas $absensi, KonfirmasiKehadiranManualAction $konfirmasi): JsonResponse
    {
        $data = $request->validate([
            'catatan' => ['required', 'string', 'max:500'],
        ]);

        $absensi = $konfirmasi($absensi, $request->user(), $data['catatan']);

        return ApiResponse::data(new AbsensiResource($absensi->load(['jadwal.tugas', 'petugas.user', 'peninjau', 'pengonfirmasiManual'])));
    }
}
