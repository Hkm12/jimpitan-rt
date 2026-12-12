<?php

namespace App\Modules\Periode\Support;

use Carbon\CarbonImmutable;

/**
 * Atribusi bulan penarikan — aturan Sabtu (keputusan Ilham 2026-12-10, menggantikan
 * aturan Senin): sebuah penarikan masuk ke bulan kalender HARI SABTU minggu
 * periodenya, bukan bulan hari Seninnya. Contoh: periode Senin 30 Nov 2026 –
 * Sabtu 5 Des 2026 masuk bulan 2026-12.
 *
 * Satu-satunya sumber kebenaran pemetaan periode → bulan. Periode selalu mulai
 * Senin (ISO), jadi Sabtu selalu tanggal_mulai + 5 hari.
 */
final class BulanPenarikan
{
    /** Kunci bulan "Y-m" dari tanggal_mulai (Senin) sebuah periode. */
    public static function kunciDariTanggalMulai(string $tanggalMulai): string
    {
        return CarbonImmutable::parse($tanggalMulai)->addDays(5)->format('Y-m');
    }

    /**
     * Rentang [mulai, akhir) atas tanggal_mulai periode-periode yang Sabtu-nya
     * jatuh pada bulan (tahun, bulan) yang diminta — untuk filter query.
     *
     * @return array{mulai: string, akhir: string} tanggal "Y-m-d"
     */
    public static function rentangTanggalMulai(int $tahun, int $bulan): array
    {
        $awal = CarbonImmutable::create($tahun, $bulan, 1);

        return [
            'mulai' => $awal->subDays(5)->toDateString(),
            'akhir' => $awal->addMonth()->subDays(5)->toDateString(),
        ];
    }
}
