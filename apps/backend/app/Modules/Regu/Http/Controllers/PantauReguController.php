<?php

namespace App\Modules\Regu\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Regu\Support\PenentuRegu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Pantau penarikan per regu untuk Admin/bendahara (K-36). Dipanggil berkala (±10 detik)
 * oleh Web Admin agar tampil hampir realtime (A-108).
 */
class PantauReguController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'periode_id' => ['sometimes', 'uuid', 'exists:periode_jimpitan,id'],
            'tanggal' => ['sometimes', 'date_format:Y-m-d'],
        ]);
        $hariIni = WaktuServer::hariIni()->toDateString();

        $periode = isset($data['periode_id'])
            ? PeriodeJimpitan::query()->findOrFail($data['periode_id'])
            : (PeriodeJimpitan::query()->where('tanggal_mulai', '<=', $hariIni)->where('tanggal_selesai', '>=', $hariIni)->first()
                ?? PeriodeJimpitan::query()->orderByDesc('tanggal_mulai')->first());

        if ($periode === null) {
            return ApiResponse::data(['periode' => null, 'tanggal' => null, 'tanggal_tersedia' => [], 'regu' => []]);
        }

        $tanggalTersedia = JadwalPetugas::query()->where('periode_id', $periode->id)
            ->where('status', StatusJadwal::Terjadwal->value)
            ->distinct()->orderBy('tanggal_tugas')->pluck('tanggal_tugas')
            ->map(fn ($t) => substr((string) $t, 0, 10))->values();

        // Default: hari ini bila ada jadwal; selain itu tanggal jadwal terakhir yang sudah lewat, atau yang pertama.
        $tanggal = $data['tanggal']
            ?? ($tanggalTersedia->contains($hariIni) ? $hariIni
                : ($tanggalTersedia->filter(fn ($t) => $t <= $hariIni)->last() ?? $tanggalTersedia->first()));

        return ApiResponse::data([
            'periode' => ['id' => $periode->id, 'kode' => $periode->kode, 'status' => $periode->status->value],
            'tanggal' => $tanggal,
            'tanggal_tersedia' => $tanggalTersedia->all(),
            'regu' => $tanggal === null ? [] : PenentuRegu::semuaRegu($periode, $tanggal),
            'waktu_server' => WaktuServer::iso(WaktuServer::sekarang()),
        ]);
    }
}
