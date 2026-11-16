<?php

namespace App\Modules\Absensi\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Pengguna\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Admin meninjau absensi (WA-07): mengonfirmasi absensi offline dan/atau mengoreksi waktunya.
 * Setiap koreksi dicatat di audit log beserta nilai lamanya.
 */
final class KonfirmasiAbsensiAction
{
    public function __invoke(AbsensiPetugas $absensi, User $oleh, string $catatan, ?CarbonImmutable $waktuMasuk, ?CarbonImmutable $waktuPulang): AbsensiPetugas
    {
        return DB::transaction(function () use ($absensi, $oleh, $catatan, $waktuMasuk, $waktuPulang) {
            $absensi = AbsensiPetugas::query()->lockForUpdate()->findOrFail($absensi->id);
            $sebelum = $absensi->getOriginal();

            if ($waktuPulang !== null && $absensi->waktu_pulang === null) {
                throw new AturanBisnisException('BELUM_ABSEN_PULANG', 'Petugas belum absen pulang, waktu pulang tidak dapat dikoreksi.');
            }

            $masuk = $waktuMasuk ?? CarbonImmutable::instance($absensi->waktu_masuk);
            $pulang = $waktuPulang ?? ($absensi->waktu_pulang ? CarbonImmutable::instance($absensi->waktu_pulang) : null);
            if ($pulang !== null && $pulang->lt($masuk)) {
                throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                    ['waktu_pulang' => ['Waktu pulang tidak boleh sebelum waktu masuk.']]);
            }

            $absensi->fill([
                'waktu_masuk' => $masuk,
                'waktu_pulang' => $pulang,
                'ditinjau_oleh' => $oleh->id,
                'ditinjau_at' => now(),
                'catatan' => trim(($absensi->catatan ? $absensi->catatan."\n" : '').'Tinjauan admin: '.$catatan),
            ]);
            $absensi->hitungUlangStatus();
            $absensi->save();

            AuditLogger::catatPerubahan('absensi.konfirmasi', $absensi, $sebelum);

            return $absensi;
        });
    }
}
