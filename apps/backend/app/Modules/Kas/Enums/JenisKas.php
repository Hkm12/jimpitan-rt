<?php

namespace App\Modules\Kas\Enums;

enum JenisKas: string
{
    case Masuk = 'masuk';
    case Keluar = 'keluar';

    public function kebalikan(): self
    {
        return $this === self::Masuk ? self::Keluar : self::Masuk;
    }

    public function prefixNomor(): string
    {
        return $this === self::Masuk ? 'KM' : 'KK';
    }
}
