<?php

namespace App\Modules\Jimpitan\Enums;

/** K-13 */
enum StatusPencatatan: string
{
    case Terkumpul = 'terkumpul';
    case Sebagian = 'sebagian';
    case BelumBayar = 'belum_bayar';
    case TidakAdaPenghuni = 'tidak_ada_penghuni';

    /** Status yang wajib bernominal 0. */
    public function wajibNol(): bool
    {
        return $this === self::BelumBayar || $this === self::TidakAdaPenghuni;
    }
}
