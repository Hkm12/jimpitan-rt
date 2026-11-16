<?php

namespace App\Modules\Jadwal\Support;

use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Models\PeriodeJimpitan;

/** Aturan bersama untuk membuat/mengubah/membatalkan jadwal. */
final class PenjagaJadwal
{
    public static function pastikanPeriodeDibuka(PeriodeJimpitan $periode): void
    {
        if (! $periode->dibuka()) {
            throw new AturanBisnisException('PERIODE_DITUTUP', "Periode {$periode->kode} sudah ditutup.");
        }
    }

    public static function pastikanTanggalDalamPeriode(PeriodeJimpitan $periode, string $tanggal): void
    {
        if (! $periode->memuatTanggal($tanggal)) {
            throw new AturanBisnisException(
                'VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                ['tanggal_tugas' => ["Tanggal tugas harus di dalam periode {$periode->kode}."]],
            );
        }
    }

    public static function pastikanPetugasAktif(Petugas $petugas): void
    {
        if ($petugas->trashed() || ! $petugas->user->aktif) {
            throw new AturanBisnisException('PETUGAS_NONAKTIF', 'Petugas sudah nonaktif atau dihapus.');
        }
    }

    /** Jadwal hanya boleh diubah/dibatalkan jika belum ada absensi dan pencatatan. */
    public static function pastikanBelumBerjalan(JadwalPetugas $jadwal): void
    {
        if ($jadwal->status === StatusJadwal::Dibatalkan) {
            throw new AturanBisnisException('JADWAL_DIBATALKAN', 'Jadwal ini sudah dibatalkan.');
        }

        $adaAbsensi = AbsensiPetugas::query()->where('jadwal_id', $jadwal->id)->exists();
        $adaPencatatan = PencatatanJimpitan::query()->whereHas('tugas', fn ($q) => $q->where('jadwal_id', $jadwal->id))->exists();

        if ($adaAbsensi || $adaPencatatan) {
            throw new AturanBisnisException('JADWAL_SUDAH_BERJALAN', 'Jadwal sudah berjalan (ada absensi/pencatatan) sehingga tidak dapat diubah atau dibatalkan.');
        }
    }

    public static function pastikanTidakBentrok(string $periodeId, string $petugasId, string $tanggal, ?string $kecualiId = null): void
    {
        $bentrok = JadwalPetugas::query()
            ->where('periode_id', $periodeId)
            ->where('petugas_id', $petugasId)
            ->whereDate('tanggal_tugas', $tanggal)
            ->where('status', StatusJadwal::Terjadwal->value)
            ->when($kecualiId, fn ($q) => $q->whereKeyNot($kecualiId))
            ->exists();

        if ($bentrok) {
            throw new AturanBisnisException(
                'VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                ['tanggal_tugas' => ['Petugas sudah memiliki jadwal pada tanggal tersebut.']],
            );
        }
    }
}
