<?php

namespace App\Modules\Jadwal\Support;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use Carbon\CarbonImmutable;

/**
 * Penutupan otomatis tugas (keputusan Ilham 2026-12-10): semua tugas tutup begitu hari
 * tugas (Sabtu) berganti pukul 24:00. Perintah terjadwal `jimpitan:tutup-tugas` membalik
 * status menjadi StatusTugas::Ditutup; gerbang di kelas ini ALSO menganggap tugas tertutup
 * bila statusnya masih terbuka tetapi tanggal tugasnya sudah lewat — supaya perilaku tetap
 * benar pada jeda sebelum perintah terjadwal berjalan.
 *
 * Yang ditolak setelah tutup adalah KEGIATAN BARU (absen, scan/catatan baru, serahkan).
 * Sinkronisasi atas kegiatan yang benar-benar terjadi pada hari tugas tetap diterima;
 * pembedanya adalah cap waktu pembuatan di perangkat (lihat Audit-Jadwalkan-1-Bulan.md §D).
 */
final class PenjagaTugas
{
    public const KODE_TUTUP = 'TUGAS_SUDAH_TUTUP';

    /** Tugas dianggap tertutup: status Ditutup, atau masih terbuka tetapi hari tugas sudah lewat. */
    public static function sudahTutup(TugasPetugas $tugas): bool
    {
        if ($tugas->status === StatusTugas::Ditutup) {
            return true;
        }

        if (! $tugas->status->bisaDiubahPetugas()) {
            return false;
        }

        $tanggalTugas = $tugas->jadwal?->tanggal_tugas?->toDateString();

        return $tanggalTugas !== null && WaktuServer::hariIni()->toDateString() > $tanggalTugas;
    }

    /** Lempar TUGAS_SUDAH_TUTUP bila tugas sudah tertutup (untuk kegiatan baru tanpa kecuali). */
    public static function pastikanBelumTutup(TugasPetugas $tugas): void
    {
        if (self::sudahTutup($tugas)) {
            throw new AturanBisnisException(self::KODE_TUTUP, self::pesan($tugas));
        }
    }

    /**
     * Untuk sinkronisasi: kegiatan yang dibuat pada/ sebelum tanggal tugas tetap diterima
     * walau tugas sudah tertutup; yang dibuat sesudahnya tidak.
     */
    public static function sinkronMasihDiterima(TugasPetugas $tugas, CarbonImmutable $dibuatPada): bool
    {
        if (! self::sudahTutup($tugas)) {
            return true;
        }

        $tanggalBuat = $dibuatPada->setTimezone(WaktuServer::zona())->toDateString();
        $tanggalTugas = $tugas->jadwal?->tanggal_tugas?->toDateString();

        return $tanggalTugas !== null && $tanggalBuat <= $tanggalTugas;
    }

    /** Sama seperti sinkronMasihDiterima(), tetapi melempar TUGAS_SUDAH_TUTUP bila tidak diterima. */
    public static function pastikanSinkronMasihDiterima(TugasPetugas $tugas, CarbonImmutable $dibuatPada): void
    {
        if (! self::sinkronMasihDiterima($tugas, $dibuatPada)) {
            throw new AturanBisnisException(self::KODE_TUTUP, self::pesan($tugas));
        }
    }

    public static function pesan(TugasPetugas $tugas): string
    {
        $tanggal = $tugas->jadwal?->tanggal_tugas?->toDateString() ?? '-';

        return "Tugas ini sudah ditutup otomatis karena hari tugas ({$tanggal}) sudah lewat. "
            .'Kegiatan baru (absen, mencatat, menyerahkan) tidak lagi diterima; '
            .'catatan yang dibuat pada hari tugas tetap bisa disinkronkan.';
    }
}
