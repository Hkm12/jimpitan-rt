<?php

namespace App\Modules\Jadwal\Http\Controllers;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Actions\SerahkanTugasAction;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Http\Resources\JadwalResource;
use App\Modules\Jadwal\Http\Resources\TugasResource;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jadwal\Support\RekapTugas;
use App\Modules\Periode\Enums\StatusPeriode;
use App\Modules\Periode\Http\Resources\PeriodeResource;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** AP-02 dashboard & AP-08 rekap/penyerahan tugas. */
class MobileTugasController extends Controller
{
    /** Ringkasan untuk layar beranda: periode berjalan & jadwal hari ini (termasuk tugas malam kemarin yang belum pulang). */
    public function beranda(Request $request): JsonResponse
    {
        $petugas = $request->user()->petugas;
        $hariIni = WaktuServer::hariIni();

        $periode = PeriodeJimpitan::query()->where('status', StatusPeriode::Dibuka->value)
            ->where('tanggal_mulai', '<=', $hariIni->toDateString())
            ->where('tanggal_selesai', '>=', $hariIni->toDateString())->first();

        $jadwal = JadwalPetugas::query()->with(['zona', 'tugas', 'absensi'])
            ->where('petugas_id', $petugas->id)
            ->where('status', StatusJadwal::Terjadwal->value)
            ->where(fn ($q) => $q->whereDate('tanggal_tugas', $hariIni->toDateString())
                ->orWhere(fn ($q) => $q->whereDate('tanggal_tugas', $hariIni->subDay()->toDateString())
                    ->whereHas('absensi', fn ($q) => $q->whereNull('waktu_pulang'))))
            ->orderBy('tanggal_tugas')->get();

        return ApiResponse::data([
            'waktu_server' => WaktuServer::iso(WaktuServer::sekarang()),
            'periode_berjalan' => $periode === null ? null : (new PeriodeResource($periode))->resolve($request),
            'jadwal' => JadwalResource::collection($jadwal)->resolve($request),
        ]);
    }

    public function rekap(Request $request, TugasPetugas $tugas): JsonResponse
    {
        $this->pastikanMilikSendiri($request, $tugas);
        $terakhir = VerifikasiTugas::query()->where('tugas_id', $tugas->id)->latest('created_at')->first();

        return ApiResponse::data([
            'tugas' => (new TugasResource($tugas))->resolve($request),
            'rekap' => RekapTugas::hitung($tugas),
            // Alasan penolakan / hasil verifikasi terakhir agar petugas tahu yang harus diperbaiki.
            'verifikasi_terakhir' => $terakhir === null ? null : [
                'keputusan' => $terakhir->keputusan->value,
                'catatan' => $terakhir->catatan,
                'uang_diterima_admin' => $terakhir->uang_diterima_admin,
                'created_at' => WaktuServer::iso($terakhir->created_at),
            ],
        ]);
    }

    public function serahkan(Request $request, TugasPetugas $tugas, SerahkanTugasAction $serahkan): JsonResponse
    {
        $this->pastikanMilikSendiri($request, $tugas);

        $data = $request->validate([
            'uang_diserahkan' => ['required', 'integer', 'min:0', 'max:100000000'],
            'jumlah_pencatatan' => ['required', 'integer', 'min:0'],
            'catatan' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $tugas = $serahkan($tugas, $request->user()->petugas, $data['uang_diserahkan'], $data['jumlah_pencatatan'], $data['catatan'] ?? null);

        return ApiResponse::data([
            'tugas' => (new TugasResource($tugas))->resolve($request),
            'rekap' => RekapTugas::hitung($tugas),
        ]);
    }

    /** Tugas petugas lain dianggap tidak ada (R-23, cegah IDOR). */
    private function pastikanMilikSendiri(Request $request, TugasPetugas $tugas): void
    {
        if ($tugas->petugas_id !== $request->user()->petugas?->id) {
            throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404);
        }
    }
}
