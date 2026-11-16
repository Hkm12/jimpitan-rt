<?php

namespace App\Modules\Periode\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;

/**
 * Membuat periode mingguan (Senin–Minggu, ISO week) yang memuat tanggal tertentu (A-10, A-11).
 * Idempoten: jika periode sudah ada, periode tersebut dikembalikan.
 */
final class BuatPeriodeAction
{
    /**
     * @return array{periode: PeriodeJimpitan, baru: bool}
     */
    public function __invoke(CarbonImmutable $tanggal, ?User $oleh = null): array
    {
        $senin = $tanggal->startOfWeek(CarbonImmutable::MONDAY)->startOfDay();
        $kode = sprintf('%d-W%02d', $senin->isoWeekYear, $senin->isoWeek);

        $ada = PeriodeJimpitan::query()->where('kode', $kode)->first();
        if ($ada !== null) {
            return ['periode' => $ada, 'baru' => false];
        }

        try {
            $periode = PeriodeJimpitan::create([
                'kode' => $kode,
                'tanggal_mulai' => $senin->toDateString(),
                'tanggal_selesai' => $senin->addDays(6)->toDateString(),
            ]);
        } catch (UniqueConstraintViolationException) {
            // Dibuat bersamaan oleh proses lain (mis. scheduler & admin).
            return ['periode' => PeriodeJimpitan::query()->where('kode', $kode)->firstOrFail(), 'baru' => false];
        }

        AuditLogger::catat('periode.buat', $periode, null, ['kode' => $kode], $oleh);

        return ['periode' => $periode, 'baru' => true];
    }
}
