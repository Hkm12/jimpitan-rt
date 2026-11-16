<?php

namespace App\Modules\Periode\Console;

use App\Core\Support\WaktuServer;
use App\Modules\Periode\Actions\BuatPeriodeAction;
use Illuminate\Console\Command;

/**
 * Membuat periode minggu berjalan (dan minggu depan) bila belum ada (A-11).
 * Dijadwalkan harian; aman dijalankan berulang.
 */
class BuatPeriodeCommand extends Command
{
    protected $signature = 'jimpitan:buat-periode';

    protected $description = 'Membuat periode jimpitan minggu ini dan minggu depan bila belum ada';

    public function handle(BuatPeriodeAction $buatPeriode): int
    {
        $hariIni = WaktuServer::hariIni();

        foreach ([$hariIni, $hariIni->addWeek()] as $tanggal) {
            ['periode' => $periode, 'baru' => $baru] = $buatPeriode($tanggal);
            $this->line(($baru ? 'Dibuat: ' : 'Sudah ada: ').$periode->kode);
        }

        return self::SUCCESS;
    }
}
