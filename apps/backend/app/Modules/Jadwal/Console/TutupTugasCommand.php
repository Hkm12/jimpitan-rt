<?php

namespace App\Modules\Jadwal\Console;

use App\Modules\Jadwal\Actions\TutupTugasOtomatisAction;
use Illuminate\Console\Command;

/**
 * Menutup otomatis tugas yang hari tugasnya sudah lewat (Sabtu 24:00, keputusan Ilham
 * 2026-12-10). Dijadwalkan harian sesudah tengah malam; idempoten.
 */
class TutupTugasCommand extends Command
{
    protected $signature = 'jimpitan:tutup-tugas';

    protected $description = 'Menutup otomatis tugas yang hari tugasnya sudah lewat dan masih terbuka';

    public function handle(TutupTugasOtomatisAction $tutup): int
    {
        $jumlah = $tutup();
        $this->line("Tugas ditutup otomatis: {$jumlah}");

        return self::SUCCESS;
    }
}
