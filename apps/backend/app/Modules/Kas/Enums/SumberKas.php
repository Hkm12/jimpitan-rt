<?php

namespace App\Modules\Kas\Enums;

enum SumberKas: string
{
    case Jimpitan = 'jimpitan';
    case Manual = 'manual';
    case Pembalikan = 'pembalikan';
    case Denda = 'denda';
}
