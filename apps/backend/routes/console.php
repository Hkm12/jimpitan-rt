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

// Bersihkan token Sanctum yang sudah kedaluwarsa (A-61).
Schedule::command('sanctum:prune-expired --hours=24')->dailyAt('03:17')->timezone(config('jimpitan.zona_waktu'));
