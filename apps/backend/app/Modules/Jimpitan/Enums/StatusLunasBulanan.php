<?php

namespace App\Modules\Jimpitan\Enums;

/** Status posisi jimpitan bulanan sebuah rumah (hitungan dari pencatatan mingguan + verifikasi admin). */
enum StatusLunasBulanan: string
{
    case BelumLunas = 'belum_lunas';
    case MencapaiTarget = 'mencapai_target';
    case LunasTerverifikasi = 'lunas_terverifikasi';
}
