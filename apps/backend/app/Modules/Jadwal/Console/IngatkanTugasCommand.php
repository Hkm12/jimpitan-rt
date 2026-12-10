<?php

namespace App\Modules\Jadwal\Console;

use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Notifikasi\Support\PemberitahuJadwal;
use Illuminate\Console\Command;

/**
 * Pengingat tugas hari-H (keputusan Ilham 2026-12-10): push pukul 08:00 pada hari tugas
 * (dijadwalkan Sabtu 08:00) hanya kepada petugas yang terjadwal hari itu. Inilah
 * satu-satunya push penjadwalan untuk jadwal hasil wizard bulanan — tidak ada push saat
 * jadwal dibuat. Menjalankan ulang perintah pada hari yang sama mengirim ulang pengingat.
 */
class IngatkanTugasCommand extends Command
{
    protected $signature = 'jimpitan:ingatkan-tugas';

    protected $description = 'Mengirim push pengingat kepada petugas yang bertugas hari ini';

    public function handle(PemberitahuJadwal $pemberitahu): int
    {
        $hariIni = WaktuServer::hariIni()->toDateString();

        $jadwal = JadwalPetugas::query()
            ->where('status', StatusJadwal::Terjadwal->value)
            ->whereDate('tanggal_tugas', $hariIni)
            ->orderBy('jam_mulai')
            ->get();

        foreach ($jadwal as $j) {
            $pemberitahu->pengingatTugasHariIni($j);
        }

        $this->line("Pengingat tugas dikirim untuk {$jadwal->count()} jadwal tanggal {$hariIni}.");

        return self::SUCCESS;
    }
}
