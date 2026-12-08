<?php

namespace App\Modules\Denda\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Enums\SumberAbsensi;
use App\Modules\Absensi\Support\Kehadiran;
use App\Modules\Denda\Enums\StatusDenda;
use App\Modules\Denda\Models\DendaPetugas;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Models\JadwalPetugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Rekap absensi & tunggakan denda milik petugas yang login (K-39), untuk layar "Rekap Saya" di HP.
 * Rentang default 3 bulan terakhir.
 */
class MobileRekapSayaController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $data = $request->validate([
            'dari' => ['sometimes', 'date_format:Y-m-d'],
            'sampai' => ['sometimes', 'date_format:Y-m-d', 'after_or_equal:dari'],
        ]);
        $petugas = $request->user()->petugas;
        $hariIni = WaktuServer::hariIni();
        $dari = $data['dari'] ?? $hariIni->subMonths(3)->toDateString();
        $sampai = $data['sampai'] ?? $hariIni->addDays(14)->toDateString();
        $batasAbsen = $hariIni->subDay()->toDateString(); // jadwal <= ini sudah lewat batas absensi (A-88)

        $jadwal = JadwalPetugas::query()->with(['absensi', 'zona', 'periode', 'tugas'])
            ->where('petugas_id', $petugas->id)
            ->whereBetween('tanggal_tugas', [$dari, $sampai])
            ->orderByDesc('tanggal_tugas')->get();

        $denda = DendaPetugas::query()->with('kas')
            ->where('petugas_id', $petugas->id)->get()->keyBy('jadwal_id');

        $riwayat = $jadwal->map(function (JadwalPetugas $j) use ($denda, $batasAbsen, $hariIni) {
            $tanggal = $j->tanggal_tugas->toDateString();
            $absensi = $j->absensi;
            // Aturan 2026-12-08: hadir = absen masuk DAN (menarik >= 1 rumah ATAU konfirmasi
            // manual bendahara); selama masa tenggang absensi, absensi dihitung hadir sementara.
            $hadir = Kehadiran::terhitungHadir($j, $absensi, $hariIni);
            $status = match (true) {
                $j->status === StatusJadwal::Dibatalkan => 'dibatalkan',
                $hadir => 'hadir',
                $absensi !== null || $tanggal < $batasAbsen => 'tidak_hadir',
                default => 'akan_datang',
            };
            $d = $denda->get($j->id);

            return [
                'jadwal_id' => $j->id,
                'tanggal_tugas' => $tanggal,
                'periode' => $j->periode->kode,
                'regu' => $j->zona?->nama,
                'status' => $status,
                'jumlah_penarikan' => Kehadiran::jumlahPenarikan($j),
                'konfirmasi_manual' => $absensi?->konfirmasi_manual_at !== null,
                'waktu_masuk' => WaktuServer::iso($absensi?->waktu_masuk),
                'waktu_pulang' => WaktuServer::iso($absensi?->waktu_pulang),
                'absen_offline' => $absensi !== null
                    && ($absensi->sumber_masuk === SumberAbsensi::Offline || $absensi->sumber_pulang === SumberAbsensi::Offline),
                'denda' => $d === null ? null : [
                    'id' => $d->id, 'nominal' => $d->nominal, 'status' => $d->status->value,
                    'dibayar_at' => WaktuServer::iso($d->dibayar_at), 'alasan_bebas' => $d->alasan_bebas,
                ],
            ];
        });

        $semuaDenda = $denda->values();
        $belum = $semuaDenda->where('status', StatusDenda::BelumDibayar);
        $selesai = $riwayat->whereIn('status', ['hadir', 'tidak_hadir']);

        return ApiResponse::data([
            'dari' => $dari,
            'sampai' => $sampai,
            'kehadiran' => [
                'jumlah_jadwal' => $selesai->count(),
                'hadir' => $riwayat->where('status', 'hadir')->count(),
                'tidak_hadir' => $riwayat->where('status', 'tidak_hadir')->count(),
                'dibatalkan' => $riwayat->where('status', 'dibatalkan')->count(),
                'akan_datang' => $riwayat->where('status', 'akan_datang')->count(),
                'persen_hadir' => $selesai->isEmpty() ? null : (int) round(100 * $riwayat->where('status', 'hadir')->count() / $selesai->count()),
            ],
            // Tunggakan denda dihitung dari SEMUA denda (bukan hanya rentang tanggal).
            'denda' => [
                'jumlah_belum_dibayar' => $belum->count(),
                'total_belum_dibayar' => (int) $belum->sum('nominal'),
                'total_lunas' => (int) $semuaDenda->where('status', StatusDenda::Lunas)->sum('nominal'),
                'jumlah_dibebaskan' => $semuaDenda->where('status', StatusDenda::Dibebaskan)->count(),
            ],
            'riwayat' => $riwayat->values()->all(),
            'waktu_server' => WaktuServer::iso(WaktuServer::sekarang()),
        ]);
    }
}
