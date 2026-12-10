<?php

namespace App\Modules\Jadwal\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jadwal\Support\PenjagaJadwal;
use App\Modules\Notifikasi\Support\PemberitahuJadwal;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Illuminate\Support\Facades\DB;

/** Membuat jadwal + tugasnya sekaligus (A-13, A-14). */
final class BuatJadwalAction
{
    public function __construct(private readonly PemberitahuJadwal $pemberitahu) {}

    /**
     * @param  array{periode_id: string, petugas_id: string, tanggal_tugas: string, jam_mulai?: ?string, jam_selesai?: ?string, zona_id?: ?string, catatan?: ?string}  $data
     * @param  bool  $beriTahu  false = jangan kirim push "jadwal dibuat" (dipakai wizard
     *                          Jadwalkan 1 Bulan: keputusan Ilham 2026-12-10, petugas hanya
     *                          diingatkan pada hari tugasnya pukul 08:00).
     */
    public function __invoke(array $data, User $oleh, bool $catatAudit = true, bool $beriTahu = true): JadwalPetugas
    {
        return DB::transaction(function () use ($data, $oleh, $catatAudit, $beriTahu) {
            $periode = PeriodeJimpitan::query()->lockForUpdate()->findOrFail($data['periode_id']);
            $petugas = Petugas::query()->with('user')->findOrFail($data['petugas_id']);

            PenjagaJadwal::pastikanPeriodeDibuka($periode);
            PenjagaJadwal::pastikanTanggalDalamPeriode($periode, $data['tanggal_tugas']);
            PenjagaJadwal::pastikanPetugasAktif($petugas);
            PenjagaJadwal::pastikanTidakBentrok($periode->id, $petugas->id, $data['tanggal_tugas']);

            $jadwal = JadwalPetugas::create($data + ['dibuat_oleh' => $oleh->id]);
            TugasPetugas::create([
                'jadwal_id' => $jadwal->id,
                'periode_id' => $periode->id,
                'petugas_id' => $petugas->id,
            ]);

            if ($catatAudit) {
                AuditLogger::catat('jadwal.buat', $jadwal, null, $jadwal->only(['periode_id', 'petugas_id', 'tanggal_tugas', 'zona_id']), $oleh);
            }

            // Notifikasi push ke HP petugas (tidak pernah menggagalkan pembuatan jadwal).
            if ($beriTahu) {
                $this->pemberitahu->jadwalDibuat($jadwal);
            }

            return $jadwal;
        });
    }
}
