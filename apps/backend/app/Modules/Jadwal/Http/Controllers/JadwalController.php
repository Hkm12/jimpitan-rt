<?php

namespace App\Modules\Jadwal\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Jadwal\Actions\BatalkanJadwalAction;
use App\Modules\Jadwal\Actions\BuatJadwalAction;
use App\Modules\Jadwal\Actions\SalinJadwalAction;
use App\Modules\Jadwal\Actions\UbahJadwalAction;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Http\Requests\SimpanJadwalRequest;
use App\Modules\Jadwal\Http\Resources\JadwalResource;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** WA-06: Jadwal petugas. */
class JadwalController extends Controller
{
    private const RELASI = ['petugas.user', 'zona', 'tugas', 'absensi'];

    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate([
            'periode_id' => ['sometimes', 'uuid'],
            'petugas_id' => ['sometimes', 'uuid'],
            'tanggal' => ['sometimes', 'date_format:Y-m-d'],
            'status' => ['sometimes', Rule::enum(StatusJadwal::class)],
        ]);

        $data = JadwalPetugas::query()->with(self::RELASI)
            ->when($filter['periode_id'] ?? null, fn ($q, $v) => $q->where('periode_id', $v))
            ->when($filter['petugas_id'] ?? null, fn ($q, $v) => $q->where('petugas_id', $v))
            ->when($filter['tanggal'] ?? null, fn ($q, $v) => $q->whereDate('tanggal_tugas', $v))
            ->when($filter['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->orderBy('tanggal_tugas')->orderBy('jam_mulai')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, JadwalResource::class);
    }

    public function store(SimpanJadwalRequest $request, BuatJadwalAction $buat): JsonResponse
    {
        $jadwal = $buat($request->validated(), $request->user());

        return ApiResponse::data(new JadwalResource($jadwal->load(self::RELASI)), 201);
    }

    public function show(JadwalPetugas $jadwal): JsonResponse
    {
        return ApiResponse::data(new JadwalResource($jadwal->load(self::RELASI)));
    }

    public function update(SimpanJadwalRequest $request, JadwalPetugas $jadwal, UbahJadwalAction $ubah): JsonResponse
    {
        $jadwal = $ubah($jadwal, $request->validated());

        return ApiResponse::data(new JadwalResource($jadwal->load(self::RELASI)));
    }

    /** "Hapus" = batalkan; data tetap tersimpan. */
    public function destroy(Request $request, JadwalPetugas $jadwal, BatalkanJadwalAction $batalkan): JsonResponse
    {
        $data = $request->validate(['alasan' => ['sometimes', 'nullable', 'string', 'max:255']]);
        $jadwal = $batalkan($jadwal, $data['alasan'] ?? null);

        return ApiResponse::data(new JadwalResource($jadwal->load(self::RELASI)));
    }

    public function salin(Request $request, SalinJadwalAction $salin): JsonResponse
    {
        $data = $request->validate([
            'dari_periode_id' => ['required', 'uuid', Rule::exists('periode_jimpitan', 'id')],
            'ke_periode_id' => ['required', 'uuid', Rule::exists('periode_jimpitan', 'id')],
        ]);

        $hasil = $salin(
            PeriodeJimpitan::query()->findOrFail($data['dari_periode_id']),
            PeriodeJimpitan::query()->findOrFail($data['ke_periode_id']),
            $request->user(),
        );

        return ApiResponse::data($hasil);
    }
}
