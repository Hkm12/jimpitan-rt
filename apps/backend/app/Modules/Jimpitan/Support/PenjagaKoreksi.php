<?php

namespace App\Modules\Jimpitan\Support;

use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;

/** Koreksi Admin atas pencatatan hanya selama periode dibuka dan tugas belum diverifikasi. */
final class PenjagaKoreksi
{
    public static function pastikanBolehDikoreksi(PencatatanJimpitan $pencatatan): void
    {
        if (! $pencatatan->periode->dibuka()) {
            throw new AturanBisnisException('PERIODE_DITUTUP', "Periode {$pencatatan->periode->kode} sudah ditutup.");
        }
        if ($pencatatan->tugas->status === StatusTugas::Diverifikasi) {
            throw new AturanBisnisException('TUGAS_SUDAH_DIVERIFIKASI', 'Tugas sudah diverifikasi; koreksi dilakukan lewat transaksi kas pembalik.');
        }
    }
}
