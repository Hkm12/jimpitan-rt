<?php

namespace App\Modules\Absensi\Enums;

enum StatusAbsensi: string
{
    case Masuk = 'masuk';
    case Selesai = 'selesai';
    case PerluTinjauan = 'perlu_tinjauan';
}
