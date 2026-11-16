<?php

namespace App\Modules\Kas\Enums;

enum StatusKas: string
{
    case Draft = 'draft';
    case Diverifikasi = 'diverifikasi';
    case Dibatalkan = 'dibatalkan';
}
