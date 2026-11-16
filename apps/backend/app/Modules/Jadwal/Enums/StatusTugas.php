<?php

namespace App\Modules\Jadwal\Enums;

/** Siklus tugas (A-31): berlangsung → diserahkan → diverifikasi / ditolak → diserahkan ... */
enum StatusTugas: string
{
    case Berlangsung = 'berlangsung';
    case Diserahkan = 'diserahkan';
    case Diverifikasi = 'diverifikasi';
    case Ditolak = 'ditolak';
    case Dibatalkan = 'dibatalkan';

    /** Petugas masih boleh menambah/mengubah pencatatan (A-27). */
    public function bisaDiubahPetugas(): bool
    {
        return $this === self::Berlangsung || $this === self::Ditolak;
    }
}
