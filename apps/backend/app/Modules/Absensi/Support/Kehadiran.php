<?php

namespace App\Modules\Absensi\Support;

use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use Carbon\CarbonImmutable;

/**
 * Aturan kehadiran sah (desain terkunci 2026-12-08): absen masuk saja TIDAK cukup —
 * petugas dihitung hadir bila malam itu menarik minimal 1 rumah (pencatatan aktif pada
 * tugasnya), ATAU kehadirannya dikonfirmasi manual oleh bendahara/Admin (kasus hadir
 * tetapi tidak menarik satu rumah pun, dikonfirmasi saat kumpul setor di rumah bendahara).
 *
 * Penilaian bersifat final setelah masa tenggang absensi berakhir (hari tugas + 1, A-88);
 * selama masa tenggang berjalan, absensi yang ada dihitung hadir sementara karena
 * pencatatan offline masih bisa masuk.
 */
final class Kehadiran
{
    /** @var array<string, int> cache per request: jadwal_id → jumlah penarikan */
    private static array $cachePenarikan = [];

    public static function jumlahPenarikan(JadwalPetugas $jadwal): int
    {
        if (isset(self::$cachePenarikan[$jadwal->id])) {
            return self::$cachePenarikan[$jadwal->id];
        }

        // Aplikasi menonaktifkan lazy loading: jangan sentuh relasi yang belum dimuat.
        $tugasId = $jadwal->relationLoaded('tugas')
            ? $jadwal->tugas?->id
            : TugasPetugas::query()->where('jadwal_id', $jadwal->id)->value('id');

        return self::$cachePenarikan[$jadwal->id] = $tugasId === null ? 0 : PencatatanJimpitan::query()
            ->where('tugas_id', $tugasId)
            ->where('status_data', StatusData::Aktif->value)
            ->count();
    }

    /** Penilaian ketat (dipakai mesin denda setelah masa tenggang lewat). */
    public static function sah(AbsensiPetugas $absensi): bool
    {
        if ($absensi->konfirmasi_manual_at !== null) {
            return true;
        }

        $jadwal = $absensi->relationLoaded('jadwal')
            ? $absensi->jadwal
            : JadwalPetugas::query()->with('tugas')->find($absensi->jadwal_id);

        return $jadwal !== null && self::jumlahPenarikan($jadwal) >= 1;
    }

    /**
     * Penilaian untuk tampilan (rekap petugas & laporan): absensi dihitung hadir selama masa
     * tenggang masih berjalan; setelah lewat, berlaku penilaian ketat {@see sah()}.
     */
    public static function terhitungHadir(JadwalPetugas $jadwal, ?AbsensiPetugas $absensi, CarbonImmutable $hariIni): bool
    {
        if ($absensi === null) {
            return false;
        }

        $batasAbsen = $hariIni->subDay()->toDateString(); // tanggal < ini = masa tenggang sudah lewat
        if ($jadwal->tanggal_tugas->toDateString() >= $batasAbsen) {
            return true;
        }

        return self::sah($absensi);
    }
}
