<?php

namespace App\Modules\Denda\Console;

use App\Modules\Denda\Actions\TerbitkanDendaAction;
use Illuminate\Console\Command;

/** Menerbitkan denda tidak hadir yang jatuh tempo (K-37). Dijadwalkan harian; idempoten. */
class TerbitkanDendaCommand extends Command
{
    protected $signature = 'jimpitan:terbitkan-denda';

    protected $description = 'Menerbitkan denda untuk petugas yang tidak hadir pada jadwalnya';

    public function handle(TerbitkanDendaAction $terbitkan): int
    {
        $hasil = $terbitkan();
        $this->line($hasil['nominal'] === 0 ? 'Denda dinonaktifkan (nominal 0).' : "Denda diterbitkan: {$hasil['diterbitkan']}");

        return self::SUCCESS;
    }
}
