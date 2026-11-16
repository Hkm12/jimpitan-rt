<?php

namespace App\Modules\Denda\Enums;

enum StatusDenda: string
{
    case BelumDibayar = 'belum_dibayar';
    case Lunas = 'lunas';
    case Dibebaskan = 'dibebaskan';
}
