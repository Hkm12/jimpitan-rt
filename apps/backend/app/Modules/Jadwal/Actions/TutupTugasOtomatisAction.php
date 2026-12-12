<?php

namespace App\Modules\Jadwal\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use Illuminate\Support\Facades\DB;

/**
 * Penutupan otomatis tugas (keputusan Ilham 2026-12-10): begitu hari tugas berganti
 * (Sabtu 24:00), semua tugas malam itu yang masih terbuka (berlangsung/ditolak) ditutup
 * menjadi StatusTugas::Ditutup. Setelah itu kegiatan baru ditolak (lihat PenjagaTugas);
 * sinkronisasi catatan yang dibuat pada hari tugas tetap diterima.
 *
 * Idempoten: tugas yang sudah ditutup/diserahkan/diverifikasi/dibatalkan tidak disentuh,
 * jadi aman dijalankan berulang oleh perintah terjadwal harian.
 */
final class TutupTugasOtomatisAction
{
    /** @return int jumlah tugas yang ditutup pada pemanggilan ini */
    public function __invoke(): int
    {
        $hariIni = WaktuServer::hariIni()->toDateString();

        $kandidat = TugasPetugas::query()
            ->with('jadwal')
            ->whereIn('status', [StatusTugas::Berlangsung->value, StatusTugas::Ditolak->value])
            ->whereHas('jadwal', fn ($q) => $q->whereDate('tanggal_tugas', '<', $hariIni))
            ->get();

        $jumlah = 0;
        foreach ($kandidat as $tugas) {
            DB::transaction(function () use ($tugas, &$jumlah) {
                $terkunci = TugasPetugas::query()->lockForUpdate()->find($tugas->id);
                if ($terkunci === null || ! $terkunci->status->bisaDiubahPetugas()) {
                    return;
                }
                $terkunci->forceFill(['status' => StatusTugas::Ditutup])->save();
                $jumlah++;
            });
        }

        if ($jumlah > 0) {
            AuditLogger::catat('tugas.tutup_otomatis', 'tugas_petugas', null, [
                'jumlah' => $jumlah,
                'sebelum_tanggal' => $hariIni,
            ]);
        }

        return $jumlah;
    }
}
