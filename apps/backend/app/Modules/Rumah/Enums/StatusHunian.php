<?php

namespace App\Modules\Rumah\Enums;

/** Status hunian rumah (A-28). Rumah tidak_aktif tidak muncul di daftar tagihan. */
enum StatusHunian: string
{
    case Dihuni = 'dihuni';
    case Kosong = 'kosong';
    case TidakAktif = 'tidak_aktif';
}
