<?php

namespace App\Modules\Jadwal\Enums;

/**
 * Siklus tugas (A-31): berlangsung → diserahkan → diverifikasi / ditolak → diserahkan ...
 * Ditutup: penutupan otomatis Sabtu 24:00 (keputusan Ilham 2026-12-10) untuk tugas yang
 * masih terbuka saat hari tugas berganti — status akhir dari sisi petugas; sinkronisasi
 * catatan yang dibuat pada hari tugas tetap diterima (lihat PenjagaTugas).
 */
enum StatusTugas: string
{
    case Berlangsung = 'berlangsung';
    case Diserahkan = 'diserahkan';
    case Diverifikasi = 'diverifikasi';
    case Ditolak = 'ditolak';
    case Dibatalkan = 'dibatalkan';
    case Ditutup = 'ditutup';

    /** Petugas masih boleh menambah/mengubah pencatatan (A-27). */
    public function bisaDiubahPetugas(): bool
    {
        return $this === self::Berlangsung || $this === self::Ditolak;
    }
}
