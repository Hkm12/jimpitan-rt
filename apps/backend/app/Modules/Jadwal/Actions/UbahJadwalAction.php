<?php

namespace App\Modules\Jadwal\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Support\PenjagaJadwal;
use App\Modules\Notifikasi\Support\PemberitahuJadwal;
use Illuminate\Support\Facades\DB;

/** Mengubah jadwal yang belum berjalan. Petugas tidak bisa diganti (buat jadwal baru). */
final class UbahJadwalAction
{
    public function __construct(private readonly PemberitahuJadwal $pemberitahu) {}

    /** @param array<string, mixed> $data */
    public function __invoke(JadwalPetugas $jadwal, array $data): JadwalPetugas
    {
        return DB::transaction(function () use ($jadwal, $data) {
            $jadwal = JadwalPetugas::query()->with('periode')->lockForUpdate()->findOrFail($jadwal->id);
            PenjagaJadwal::pastikanPeriodeDibuka($jadwal->periode);
            PenjagaJadwal::pastikanBelumBerjalan($jadwal);

            if (isset($data['tanggal_tugas'])) {
                PenjagaJadwal::pastikanTanggalDalamPeriode($jadwal->periode, $data['tanggal_tugas']);
                PenjagaJadwal::pastikanTidakBentrok($jadwal->periode_id, $jadwal->petugas_id, $data['tanggal_tugas'], $jadwal->id);
            }

            $sebelum = $jadwal->getOriginal();
            $jadwal->fill($data)->save();
            AuditLogger::catatPerubahan('jadwal.ubah', $jadwal, $sebelum);

            // Notifikasi push ke HP petugas (tidak pernah menggagalkan pengubahan jadwal).
            $this->pemberitahu->jadwalDiubah($jadwal);

            return $jadwal;
        });
    }
}
