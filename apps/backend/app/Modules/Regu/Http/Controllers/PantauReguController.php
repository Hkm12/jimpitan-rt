<?php

namespace App\Modules\Regu\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Regu\Http\Resources\FotoGaleriResource;
use App\Modules\Regu\Models\SerahanRegu;
use App\Modules\Regu\Support\PenentuRegu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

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

    /** Foto dokumentasi regu pada satu catatan serahan (desain 2026-12-08), untuk layar verifikasi Admin. */
    public function fotoSerahan(SerahanRegu $serahan): StreamedResponse
    {
        abort_if($serahan->foto_path === null || ! Storage::disk('local')->exists($serahan->foto_path), 404);

        return Storage::disk('local')->response($serahan->foto_path);
    }

    /**
     * Galeri Absen (tambahan Ilham 2026-12-08): arsip semua foto dokumentasi penyerahan regu
     * dalam satu daftar — hanya serahan yang memiliki foto. Filter opsional: bulan (Y-m, menurut
     * tanggal tugas) dan zona/regu. Urutan terbaru lebih dulu.
     */
    public function galeriFoto(Request $request): JsonResponse
    {
        $data = $request->validate([
            'bulan' => ['sometimes', 'date_format:Y-m'],
            'zona_id' => ['sometimes', 'uuid', 'exists:zona,id'],
        ]);

        $daftar = SerahanRegu::query()->with(['periode', 'zona', 'penekan.user'])
            ->whereNotNull('foto_path')
            ->when($data['bulan'] ?? null, function ($q, string $bulan) {
                [$tahun, $bln] = explode('-', $bulan);
                $q->whereYear('tanggal_tugas', (int) $tahun)->whereMonth('tanggal_tugas', (int) $bln);
            })
            ->when($data['zona_id'] ?? null, fn ($q, $v) => $q->where('zona_id', $v))
            ->orderByDesc('tanggal_tugas')->orderByDesc('created_at')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($daftar, FotoGaleriResource::class);
    }
}
