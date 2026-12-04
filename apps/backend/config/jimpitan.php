<?php

/*
|--------------------------------------------------------------------------
| Konfigurasi khusus Jimpitan RT
|--------------------------------------------------------------------------
| Rujukan kode (K-xx / A-xx / R-xx) mengacu ke docs/00-keputusan-dan-asumsi.md
| dan docs/04-keamanan-risiko.md.
*/

return [

    // A-01: zona waktu bisnis. Database & aplikasi tetap memakai UTC.
    'zona_waktu' => env('JIMPITAN_ZONA_WAKTU', 'Asia/Jakarta'),

    // A-61: masa berlaku token Android.
    'token_mobile_hari' => (int) env('JIMPITAN_TOKEN_MOBILE_HARI', 30),

    // R-13: tolak operasi berbasis waktu server bila NTP belum sinkron.
    'cek_ntp' => (bool) env('JIMPITAN_CEK_NTP', false),

    // A-50: format isi QR = "<prefix><token>"
    'qr' => [
        'prefix' => 'JRT1:',
        'panjang_byte' => 32,
    ],

    // Rate limit login (R-20): percobaan per menit per kombinasi username + IP.
    'login_maks_per_menit' => 5,

    // Panjang minimal password.
    'password_min' => 8,

    // Notifikasi push Android (FCM HTTP v1) saat Admin membuat/mengubah jadwal petugas.
    // Keduanya kosong = notifikasi nonaktif dan pengiriman dilewati dengan aman
    // (lihat PANDUAN-NOTIFIKASI.md di root repo).
    'fcm' => [
        'proyek_id' => env('FCM_PROJECT_ID'),
        // Berkas JSON service account Firebase: path absolut, atau relatif ke storage/app.
        'kredensial' => env('FCM_CREDENTIALS'),
    ],

    // Super Admin awal untuk seeder.
    'admin_awal' => [
        'username' => env('JIMPITAN_ADMIN_USERNAME', 'admin'),
        'nama' => env('JIMPITAN_ADMIN_NAMA', 'Super Admin'),
        'password' => env('JIMPITAN_ADMIN_PASSWORD'),
    ],
];
