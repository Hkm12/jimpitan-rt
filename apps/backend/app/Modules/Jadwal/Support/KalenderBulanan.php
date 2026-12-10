<?php

namespace App\Modules\Jadwal\Support;

use Carbon\CarbonImmutable;

/**
 * Kalender untuk wizard "Jadwalkan 1 Bulan": daftar hari Sabtu dalam satu bulan
 * kalender. Yang menentukan baris wizard adalah tanggal Sabtunya berada di bulan
 * yang dipilih — Senin periode penampungnya boleh berada di bulan sebelumnya.
 */
final class KalenderBulanan
{
    /** @return array<int, CarbonImmutable> semua Sabtu pada bulan itu, urut menaik */
    public static function sabtuDalamBulan(int $tahun, int $bulan): array
    {
        $awal = CarbonImmutable::create($tahun, $bulan, 1);
        $sabtuPertama = $awal->isSaturday() ? $awal : $awal->next(CarbonImmutable::SATURDAY);

        $hasil = [];
        for ($s = $sabtuPertama; $s->month === $bulan; $s = $s->addWeek()) {
            $hasil[] = $s;
        }

        return $hasil;
    }

    /** Sabtu terakhir sebelum bulan yang diminta (untuk tombol salin baris pertama). */
    public static function sabtuTerakhirSebelum(int $tahun, int $bulan): ?CarbonImmutable
    {
        $awal = CarbonImmutable::create($tahun, $bulan, 1);

        return $awal->isSaturday() ? $awal->subWeek() : $awal->previous(CarbonImmutable::SATURDAY);
    }
}
