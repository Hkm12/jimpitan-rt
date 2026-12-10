<?php

namespace App\Modules\Jadwal\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jadwal\Support\PenjagaTugas;
use App\Modules\Jadwal\Support\RekapTugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\Petugas;
use Illuminate\Support\Facades\DB;

/**
 * Petugas menyerahkan tugas beserta uangnya (AP-08). Setelah diserahkan, pencatatan terkunci (A-27)
 * dan menunggu verifikasi Admin (K-14, dikerjakan di Tahap 5).
 */
final class SerahkanTugasAction
{
    public function __invoke(TugasPetugas $tugas, Petugas $petugas, int $uangDiserahkan, int $jumlahPencatatanDiPerangkat, ?string $catatan): TugasPetugas
    {
        return DB::transaction(function () use ($tugas, $petugas, $uangDiserahkan, $jumlahPencatatanDiPerangkat, $catatan) {
            $tugas = TugasPetugas::query()->lockForUpdate()->findOrFail($tugas->id);

            if ($tugas->petugas_id !== $petugas->id) {
                throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Tugas tidak ditemukan.', 404);
            }
            // Tutup otomatis (2026-12-10): menyerahkan adalah kegiatan hari tugas — setelah
            // tugas ditutup otomatis, penyerahan ditolak dengan kode khusus yang jelas.
            PenjagaTugas::pastikanBelumTutup($tugas);
            if (! $tugas->status->bisaDiubahPetugas()) {
                throw new AturanBisnisException('TUGAS_TERKUNCI', "Tugas berstatus {$tugas->status->value} dan tidak dapat diserahkan.");
            }

            $absensi = AbsensiPetugas::query()->where('jadwal_id', $tugas->jadwal_id)->first();
            if ($absensi?->waktu_pulang === null) {
                throw new AturanBisnisException('BELUM_ABSEN_PULANG', 'Lakukan absen pulang sebelum menyerahkan tugas.');
            }

            $diServer = PencatatanJimpitan::query()->where('tugas_id', $tugas->id)
                ->whereIn('status_data', [StatusData::Aktif->value, StatusData::Konflik->value])->count();
            if ($diServer !== $jumlahPencatatanDiPerangkat) {
                throw new AturanBisnisException(
                    'DATA_BELUM_TERSINKRON',
                    'Masih ada pencatatan yang belum terkirim. Lakukan sinkronisasi terlebih dahulu.',
                    detail: ['jumlah_di_server' => $diServer, 'jumlah_di_perangkat' => $jumlahPencatatanDiPerangkat],
                );
            }

            $rekap = RekapTugas::hitung($tugas);
            if ($uangDiserahkan !== $rekap['total_diterima'] && blank($catatan)) {
                throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                    ['catatan' => ['Catatan wajib diisi karena uang yang diserahkan berbeda dari total tercatat.']]);
            }

            $statusLama = $tugas->status->value;
            $tugas->forceFill([
                'status' => StatusTugas::Diserahkan,
                'jumlah_rumah' => $rekap['jumlah_rumah'],
                'total_tercatat' => $rekap['total_diterima'],
                'uang_diserahkan' => $uangDiserahkan,
                'diserahkan_at' => now(),
                'catatan_petugas' => $catatan,
            ])->save();

            AuditLogger::catat('tugas.serahkan', $tugas, ['status' => $statusLama], [
                'status' => 'diserahkan', 'total_tercatat' => $rekap['total_diterima'], 'uang_diserahkan' => $uangDiserahkan,
            ]);

            return $tugas;
        });
    }
}
