<?php

namespace App\Modules\Jadwal\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Illuminate\Support\Facades\DB;

/**
 * Menyalin jadwal terjadwal dari satu periode ke periode lain dengan hari yang sama (WA-06).
 * Jadwal yang bentrok atau petugas yang sudah nonaktif dilewati.
 */
final class SalinJadwalAction
{
    public function __construct(private readonly BuatJadwalAction $buatJadwal) {}

    /** @return array{disalin: int, dilewati: int} */
    public function __invoke(PeriodeJimpitan $dari, PeriodeJimpitan $ke, User $oleh): array
    {
        if ($dari->is($ke)) {
            throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                ['ke_periode_id' => ['Periode tujuan harus berbeda dari periode sumber.']]);
        }

        $selisihHari = (int) $dari->tanggal_mulai->diffInDays($ke->tanggal_mulai, false);

        return DB::transaction(function () use ($dari, $ke, $oleh, $selisihHari) {
            $disalin = 0;
            $dilewati = 0;

            $sumber = JadwalPetugas::query()->where('periode_id', $dari->id)
                ->where('status', StatusJadwal::Terjadwal->value)->orderBy('tanggal_tugas')->get();

            foreach ($sumber as $jadwal) {
                try {
                    DB::transaction(fn () => ($this->buatJadwal)([
                        'periode_id' => $ke->id,
                        'petugas_id' => $jadwal->petugas_id,
                        'tanggal_tugas' => $jadwal->tanggal_tugas->addDays($selisihHari)->toDateString(),
                        'jam_mulai' => $jadwal->jam_mulai,
                        'jam_selesai' => $jadwal->jam_selesai,
                        'zona_id' => $jadwal->zona_id,
                    ], $oleh, catatAudit: false));
                    $disalin++;
                } catch (AturanBisnisException $e) {
                    if ($e->kode === 'PERIODE_DITUTUP') {
                        throw $e;
                    }
                    $dilewati++;
                }
            }

            AuditLogger::catat('jadwal.salin', 'periode_jimpitan', null,
                ['dari' => $dari->kode, 'ke' => $ke->kode, 'disalin' => $disalin, 'dilewati' => $dilewati], $oleh, $ke->id);

            return ['disalin' => $disalin, 'dilewati' => $dilewati];
        });
    }
}
