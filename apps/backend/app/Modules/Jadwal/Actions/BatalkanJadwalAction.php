<?php

namespace App\Modules\Jadwal\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jadwal\Support\PenjagaJadwal;
use Illuminate\Support\Facades\DB;

/** Membatalkan jadwal yang belum berjalan; tugasnya ikut dibatalkan. Data tidak dihapus. */
final class BatalkanJadwalAction
{
    public function __invoke(JadwalPetugas $jadwal, ?string $alasan): JadwalPetugas
    {
        return DB::transaction(function () use ($jadwal, $alasan) {
            $jadwal = JadwalPetugas::query()->with('periode')->lockForUpdate()->findOrFail($jadwal->id);
            PenjagaJadwal::pastikanPeriodeDibuka($jadwal->periode);
            PenjagaJadwal::pastikanBelumBerjalan($jadwal);

            $jadwal->forceFill([
                'status' => StatusJadwal::Dibatalkan,
                'catatan' => $alasan !== null ? trim(($jadwal->catatan ?? '')."\nDibatalkan: {$alasan}") : $jadwal->catatan,
            ])->save();
            TugasPetugas::query()->where('jadwal_id', $jadwal->id)->update([
                'status' => StatusTugas::Dibatalkan->value,
                'updated_at' => now(),
            ]);

            AuditLogger::catat('jadwal.batal', $jadwal, ['status' => 'terjadwal'], ['status' => 'dibatalkan', 'alasan' => $alasan]);

            return $jadwal;
        });
    }
}
