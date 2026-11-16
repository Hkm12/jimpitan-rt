<?php

namespace App\Modules\Jadwal\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Http\Resources\JadwalResource;
use App\Modules\Jadwal\Http\Resources\TugasResource;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jadwal\Support\RekapTugas;
use App\Modules\Jimpitan\Http\Resources\PencatatanResource;
use App\Modules\Verifikasi\Http\Resources\VerifikasiResource;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Daftar & detail tugas petugas untuk Admin (verifikasi dikerjakan di Tahap 5). */
class TugasController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate([
            'periode_id' => ['sometimes', 'uuid'],
            'petugas_id' => ['sometimes', 'uuid'],
            'status' => ['sometimes', Rule::enum(StatusTugas::class)],
        ]);

        $data = TugasPetugas::query()->with(['jadwal', 'petugas.user'])
            ->when($filter['periode_id'] ?? null, fn ($q, $v) => $q->where('periode_id', $v))
            ->when($filter['petugas_id'] ?? null, fn ($q, $v) => $q->where('petugas_id', $v))
            ->when($filter['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->orderByDesc('updated_at')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, TugasResource::class);
    }

    public function show(Request $request, TugasPetugas $tugas): JsonResponse
    {
        $tugas->load(['jadwal.absensi', 'jadwal.zona', 'petugas.user']);
        $pencatatan = $tugas->pencatatan()->with(['rumah', 'periode', 'petugas.user'])->orderBy('dicatat_at_perangkat')->get();

        return ApiResponse::data([
            'tugas' => (new TugasResource($tugas))->resolve($request),
            'jadwal' => (new JadwalResource($tugas->jadwal))->resolve($request),
            'rekap' => RekapTugas::hitung($tugas),
            'pencatatan' => PencatatanResource::collection($pencatatan)->resolve($request),
            'verifikasi' => VerifikasiResource::collection(
                VerifikasiTugas::query()->with('admin')->where('tugas_id', $tugas->id)->latest('created_at')->get()
            )->resolve($request),
        ]);
    }
}
