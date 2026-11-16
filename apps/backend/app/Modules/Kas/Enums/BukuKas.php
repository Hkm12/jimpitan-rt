<?php

namespace App\Modules\Kas\Enums;

/**
 * Buku kas (K-38): kas RT (jimpitan & umum) dipisahkan dari kas denda petugas.
 * Saldo, penomoran, dan laporan dihitung per buku.
 */
enum BukuKas: string
{
    case KasRt = 'kas_rt';
    case Denda = 'denda';

    public function label(): string
    {
        return match ($this) {
            self::KasRt => 'Kas RT',
            self::Denda => 'Kas Denda',
        };
    }

    /** KM/KK untuk kas RT, DM/DK untuk kas denda. */
    public function prefixNomor(JenisKas $jenis): string
    {
        return match ($this) {
            self::KasRt => $jenis === JenisKas::Masuk ? 'KM' : 'KK',
            self::Denda => $jenis === JenisKas::Masuk ? 'DM' : 'DK',
        };
    }
}
