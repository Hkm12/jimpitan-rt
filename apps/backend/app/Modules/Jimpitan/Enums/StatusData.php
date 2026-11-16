<?php

namespace App\Modules\Jimpitan\Enums;

/** Status teknis pencatatan (A-24). */
enum StatusData: string
{
    case Aktif = 'aktif';
    case Konflik = 'konflik';
    case Dibatalkan = 'dibatalkan';
}
