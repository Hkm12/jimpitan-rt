<?php

use App\Core\Http\Controllers\UmumController;
use App\Modules\Absensi\Http\Controllers\MobileAbsensiController;
use App\Modules\Auth\Http\Controllers\MobileAuthController;
use App\Modules\Denda\Http\Controllers\MobileDendaController;
use App\Modules\Denda\Http\Controllers\MobileRekapSayaController;
use App\Modules\Jadwal\Http\Controllers\MobileTugasController;
use App\Modules\Notifikasi\Http\Controllers\MobileNotifikasiController;
use App\Modules\Regu\Http\Controllers\MobilePantauanReguController;
use App\Modules\Regu\Http\Controllers\MobileReguController;
use App\Modules\Regu\Http\Controllers\MobileRekapBulananController;
use App\Modules\Regu\Http\Controllers\MobileZonaSayaController;
use App\Modules\Sinkronisasi\Http\Controllers\SinkronisasiController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Android — /api/v1/mobile/* — hanya Petugas (K-05)
| Header wajib setelah login: Authorization: Bearer <token>, X-Device-Id: <device_id>
|--------------------------------------------------------------------------
*/

Route::get('versi', [UmumController::class, 'versiMobile'])->name('versi');
Route::post('auth/login', [MobileAuthController::class, 'login'])
    ->middleware('throttle:login')->name('auth.login');

Route::middleware(['auth:sanctum', 'peran:petugas', 'perangkat.aktif', 'akun.siap'])->group(function () {
    Route::post('auth/logout', [MobileAuthController::class, 'logout'])->name('auth.logout');
    Route::get('auth/saya', [MobileAuthController::class, 'saya'])->name('auth.saya');
    Route::put('auth/password', [MobileAuthController::class, 'gantiPassword'])
        ->middleware('throttle:login')->name('auth.password');

    Route::get('beranda', [MobileTugasController::class, 'beranda'])->name('beranda');

    // Token FCM perangkat ini untuk notifikasi tugas dari Admin.
    Route::post('notifikasi/token', [MobileNotifikasiController::class, 'simpanToken'])->name('notifikasi.token');
    Route::delete('notifikasi/token', [MobileNotifikasiController::class, 'hapusToken'])->name('notifikasi.token.hapus');

    // AP-09 Sinkronisasi offline
    Route::get('sync/pull', [SinkronisasiController::class, 'pull'])->name('sync.pull');
    Route::post('sync/push', [SinkronisasiController::class, 'push'])->name('sync.push');

    // AP-03 Absensi online (waktu server). Absensi offline dikirim lewat sync/push.
    Route::post('absensi/masuk', [MobileAbsensiController::class, 'masuk'])->name('absensi.masuk');
    Route::post('absensi/pulang', [MobileAbsensiController::class, 'pulang'])->name('absensi.pulang');

    // AP-08 Rekap & penyerahan tugas
    Route::get('tugas/{tugas}/rekap', [MobileTugasController::class, 'rekap'])->name('tugas.rekap');
    Route::post('tugas/{tugas}/serahkan', [MobileTugasController::class, 'serahkan'])->name('tugas.serahkan');

    Route::get('denda', [MobileDendaController::class, 'index'])->name('denda');
    // K-39: rekap absensi & tunggakan denda petugas
    Route::get('rekap-saya', [MobileRekapSayaController::class, 'show'])->name('rekap-saya');

    // Regu: anggota, rumah sudah/belum ditarik, total regu (K-36)
    Route::get('tugas/{tugas}/regu', [MobileReguController::class, 'show'])->name('tugas.regu');
    // Desain 2026-12-08: penyerahan bersama regu + foto dokumentasi (opsional)
    Route::post('tugas/{tugas}/regu/serahkan', [MobileReguController::class, 'serahkan'])->name('tugas.regu.serahkan');
    Route::post('tugas/{tugas}/regu/foto', [MobileReguController::class, 'unggahFoto'])->name('tugas.regu.foto.unggah');
    Route::get('tugas/{tugas}/regu/foto', [MobileReguController::class, 'lihatFoto'])->name('tugas.regu.foto.lihat');

    // Zona Saya (desain 2026-12-08): posisi bulanan resmi (terverifikasi) rumah di zona
    // regu sendiri — hanya-baca, untuk menjawab pertanyaan warga.
    Route::get('zona-saya', [MobileZonaSayaController::class, 'index'])->name('zona-saya');
    Route::get('zona-saya/rumah/{rumah}', [MobileZonaSayaController::class, 'show'])->name('zona-saya.rumah');

    // Rekap Bulanan (Kunci Zona Permanen, 2026-12-09): posisi bulanan resmi SEMUA zona,
    // hanya-baca; zona petugas sendiri diurutkan pertama. Zona Saya di atas tidak berubah.
    Route::get('rekap-bulanan', [MobileRekapBulananController::class, 'index'])->name('rekap-bulanan');
    Route::get('rekap-bulanan/rumah/{rumah}', [MobileRekapBulananController::class, 'show'])->name('rekap-bulanan.rumah');

    // Pantauan ketua zona (2026-12-09): Rekap Regu live zona yang dipimpin, hanya-baca.
    Route::get('pantauan-regu', [MobilePantauanReguController::class, 'index'])->name('pantauan-regu');
    Route::get('pantauan-regu/detail', [MobilePantauanReguController::class, 'detail'])->name('pantauan-regu.detail');
});
