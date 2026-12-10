<?php

use Illuminate\Support\Facades\Schedule;

/*
|--------------------------------------------------------------------------
| Jadwal tugas otomatis (dijalankan oleh systemd timer: php artisan schedule:run tiap menit)
|--------------------------------------------------------------------------
*/

// A-11: pastikan periode minggu ini & minggu depan ada. Idempoten, aman dijalankan harian.
Schedule::command('jimpitan:buat-periode')
    ->dailyAt('00:05')
    ->timezone(config('jimpitan.zona_waktu'))
    ->withoutOverlapping();

// K-37: terbitkan denda petugas yang tidak hadir (batas absensi H+1 sudah lewat). Idempoten.
Schedule::command('jimpitan:terbitkan-denda')
    ->dailyAt('00:15')
    ->timezone(config('jimpitan.zona_waktu'))
    ->withoutOverlapping();

// Tutup otomatis (2026-12-10): tugas Sabtu ditutup begitu hari berganti (24:00);
// dijalankan tiap hari 00:05 agar semua hari tugas tercakup. Idempoten.
Schedule::command('jimpitan:tutup-tugas')
    ->dailyAt('00:05')
    ->timezone(config('jimpitan.zona_waktu'))
    ->withoutOverlapping();

// Pengingat hari-H (2026-12-10): push Sabtu 08:00 hanya ke petugas yang bertugas hari itu.
Schedule::command('jimpitan:ingatkan-tugas')
    ->weeklyOn(6, '08:00')
    ->timezone(config('jimpitan.zona_waktu'))
    ->withoutOverlapping();

// Bersihkan token Sanctum yang sudah kedaluwarsa (A-61).
Schedule::command('sanctum:prune-expired --hours=24')->dailyAt('03:17')->timezone(config('jimpitan.zona_waktu'));
