<?php

namespace App\Modules\Absensi\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Enums\SumberAbsensi;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Pengguna\Models\Petugas;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Absen masuk & pulang (AP-03).
 *
 * - Online  : waktu resmi = waktu server saat request diterima (K-30).
 * - Offline : waktu resmi = estimasi (waktu HP + offset terhadap server dari sinkron terakhir),
 *             dibatasi tidak melebihi waktu server; status perlu_tinjauan (K-32, A-41).
 *
 * Absensi hanya diterima pada tanggal tugas atau sehari sesudahnya (tugas malam melewati tengah malam).
 */
final class CatatAbsensiAction
{
    public const MASUK = 'masuk';

    public const PULANG = 'pulang';

    /**
     * @return array{absensi: AbsensiPetugas, duplikat: bool}
     */
    public function __invoke(
        string $aksi,
        string $jadwalId,
        Petugas $petugas,
        ?Perangkat $perangkat,
        SumberAbsensi $sumber,
        ?CarbonImmutable $waktuPerangkat,
        ?int $offsetServerMs = null,
        ?string $idAbsensi = null,
    ): array {
        if (WaktuServer::statusNtp() === false) {
            throw new AturanBisnisException('JAM_SERVER_BELUM_SINKRON', 'Jam server belum tersinkron. Coba lagi beberapa saat lagi.', 503);
        }

        return DB::transaction(function () use ($aksi, $jadwalId, $petugas, $perangkat, $sumber, $waktuPerangkat, $offsetServerMs, $idAbsensi) {
            $jadwal = JadwalPetugas::query()->with('periode')->lockForUpdate()->find($jadwalId);

            if ($jadwal === null || $jadwal->petugas_id !== $petugas->id) {
                throw new AturanBisnisException('JADWAL_TIDAK_VALID', 'Jadwal tidak ditemukan untuk petugas ini.', 404);
            }
            if ($jadwal->status === StatusJadwal::Dibatalkan) {
                throw new AturanBisnisException('JADWAL_DIBATALKAN', 'Jadwal ini sudah dibatalkan.');
            }
            if (! $jadwal->periode->dibuka()) {
                throw new AturanBisnisException('PERIODE_DITUTUP', "Periode {$jadwal->periode->kode} sudah ditutup.");
            }

            $waktuResmi = $this->waktuResmi($sumber, $waktuPerangkat, $offsetServerMs);
            $this->pastikanSesuaiTanggalTugas($jadwal, $waktuResmi);

            $absensi = AbsensiPetugas::query()->where('jadwal_id', $jadwal->id)->lockForUpdate()->first();

            return $aksi === self::MASUK
                ? $this->masuk($absensi, $jadwal, $petugas, $perangkat, $sumber, $waktuResmi, $waktuPerangkat, $idAbsensi)
                : $this->pulang($absensi, $sumber, $waktuResmi, $waktuPerangkat);
        });
    }

    /** @return array{absensi: AbsensiPetugas, duplikat: bool} */
    private function masuk(?AbsensiPetugas $absensi, JadwalPetugas $jadwal, Petugas $petugas, ?Perangkat $perangkat,
        SumberAbsensi $sumber, CarbonImmutable $waktuResmi, ?CarbonImmutable $waktuPerangkat, ?string $idAbsensi): array
    {
        if ($absensi !== null) {
            if ($idAbsensi !== null && $absensi->id === $idAbsensi) {
                return ['absensi' => $absensi, 'duplikat' => true];
            }
            throw new AturanBisnisException('SUDAH_ABSEN_MASUK', 'Anda sudah absen masuk untuk jadwal ini.');
        }

        $absensi = new AbsensiPetugas([
            'jadwal_id' => $jadwal->id,
            'petugas_id' => $petugas->id,
            'waktu_masuk' => $waktuResmi,
            'waktu_masuk_perangkat' => $waktuPerangkat,
            'sumber_masuk' => $sumber,
            'perangkat_id' => $perangkat?->id,
        ]);
        if ($idAbsensi !== null) {
            $absensi->id = $idAbsensi;
        }
        $absensi->hitungUlangStatus();
        $absensi->save();

        AuditLogger::catat('absensi.masuk', $absensi, null, ['sumber' => $sumber->value, 'waktu' => $waktuResmi->toIso8601String()]);

        return ['absensi' => $absensi, 'duplikat' => false];
    }

    /** @return array{absensi: AbsensiPetugas, duplikat: bool} */
    private function pulang(?AbsensiPetugas $absensi, SumberAbsensi $sumber, CarbonImmutable $waktuResmi, ?CarbonImmutable $waktuPerangkat): array
    {
        if ($absensi === null) {
            throw new AturanBisnisException('BELUM_ABSEN_MASUK', 'Lakukan absen masuk terlebih dahulu.');
        }
        if ($absensi->waktu_pulang !== null) {
            return ['absensi' => $absensi, 'duplikat' => true];
        }

        // Waktu pulang tidak boleh lebih awal dari waktu masuk.
        $waktuPulang = $waktuResmi->lt($absensi->waktu_masuk) ? CarbonImmutable::instance($absensi->waktu_masuk) : $waktuResmi;

        $absensi->fill([
            'waktu_pulang' => $waktuPulang,
            'waktu_pulang_perangkat' => $waktuPerangkat,
            'sumber_pulang' => $sumber,
        ]);
        if ($sumber === SumberAbsensi::Offline) {
            // Bagian offline baru → perlu ditinjau lagi.
            $absensi->ditinjau_at = null;
            $absensi->ditinjau_oleh = null;
        }
        $absensi->hitungUlangStatus();
        $absensi->save();

        AuditLogger::catat('absensi.pulang', $absensi, null, ['sumber' => $sumber->value, 'waktu' => $waktuPulang->toIso8601String()]);

        return ['absensi' => $absensi, 'duplikat' => false];
    }

    private function waktuResmi(SumberAbsensi $sumber, ?CarbonImmutable $waktuPerangkat, ?int $offsetServerMs): CarbonImmutable
    {
        $sekarang = WaktuServer::sekarang();

        if ($sumber === SumberAbsensi::Online || $waktuPerangkat === null) {
            return $sekarang;
        }

        $estimasi = $waktuPerangkat->utc()->addMilliseconds($offsetServerMs ?? 0);

        return $estimasi->gt($sekarang) ? $sekarang : $estimasi;
    }

    private function pastikanSesuaiTanggalTugas(JadwalPetugas $jadwal, CarbonImmutable $waktu): void
    {
        $tanggal = $waktu->setTimezone(WaktuServer::zona())->toDateString();
        $tugas = $jadwal->tanggal_tugas->toDateString();
        $batas = $jadwal->tanggal_tugas->copy()->addDay()->toDateString();

        if ($tanggal < $tugas || $tanggal > $batas) {
            throw new AturanBisnisException(
                'DI_LUAR_JADWAL',
                "Absensi hanya dapat dilakukan pada tanggal tugas ({$tugas}) atau sehari sesudahnya.",
            );
        }
    }
}
