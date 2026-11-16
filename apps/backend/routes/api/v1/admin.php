<?php

use App\Modules\Absensi\Http\Controllers\AbsensiController;
use App\Modules\Audit\Http\Controllers\AuditLogController;
use App\Modules\Auth\Http\Controllers\AdminAuthController;
use App\Modules\Jadwal\Http\Controllers\JadwalController;
use App\Modules\Jadwal\Http\Controllers\TugasController;
use App\Modules\Jimpitan\Http\Controllers\PencatatanController;
use App\Modules\Pengaturan\Http\Controllers\PengaturanController;
use App\Modules\Pengguna\Http\Controllers\PerangkatController;
use App\Modules\Pengguna\Http\Controllers\PetugasController;
use App\Modules\Pengguna\Http\Controllers\SuperAdminController;
use App\Modules\Periode\Http\Controllers\PeriodeController;
use App\Modules\QrRumah\Http\Controllers\QrRumahController;
use App\Modules\Rumah\Http\Controllers\RumahController;
use App\Modules\Rumah\Http\Controllers\ZonaController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Admin — /api/v1/admin/* — hanya Super Admin (K-04)
|--------------------------------------------------------------------------
*/

Route::post('auth/login', [AdminAuthController::class, 'login'])
    ->middleware('throttle:login')->name('auth.login');

Route::middleware(['auth:sanctum', 'peran:super_admin', 'akun.siap'])->group(function () {
    // Rute "auth.*" tetap bisa diakses walau wajib ganti password (A-60).
    Route::post('auth/logout', [AdminAuthController::class, 'logout'])->name('auth.logout');
    Route::get('auth/saya', [AdminAuthController::class, 'saya'])->name('auth.saya');
    Route::put('auth/password', [AdminAuthController::class, 'gantiPassword'])
        ->middleware('throttle:login')->name('auth.password');

    // WA-05 Super Admin
    Route::apiResource('admin-pengguna', SuperAdminController::class)->parameters(['admin-pengguna' => 'pengguna']);
    Route::post('admin-pengguna/{pengguna}/reset-password', [SuperAdminController::class, 'resetPassword'])->name('admin-pengguna.reset-password');

    // WA-04 Petugas & perangkat
    Route::apiResource('petugas', PetugasController::class)->parameters(['petugas' => 'petugas']);
    Route::post('petugas/{petugas}/reset-password', [PetugasController::class, 'resetPassword'])->name('petugas.reset-password');
    Route::get('petugas/{petugas}/perangkat', [PerangkatController::class, 'index'])->name('petugas.perangkat');
    Route::post('perangkat/{perangkat}/cabut', [PerangkatController::class, 'cabut'])->name('perangkat.cabut');

    // WA-03 Zona & rumah
    Route::apiResource('zona', ZonaController::class)->except('show')->parameters(['zona' => 'zona']);
    Route::apiResource('rumah', RumahController::class)->parameters(['rumah' => 'rumah']);
    Route::get('rumah/{rumah}/riwayat-nominal', [RumahController::class, 'riwayatNominal'])->name('rumah.riwayat-nominal');

    // WA-08 QR rumah
    Route::get('rumah/{rumah}/qr', [QrRumahController::class, 'riwayat'])->name('qr.riwayat');
    Route::post('rumah/{rumah}/qr', [QrRumahController::class, 'buat'])->name('qr.buat');
    Route::post('qr/buat-massal', [QrRumahController::class, 'buatMassal'])->name('qr.buat-massal');
    Route::post('qr/{qr}/cabut', [QrRumahController::class, 'cabut'])->name('qr.cabut');

    // WA-09 Periode jimpitan mingguan
    Route::get('periode', [PeriodeController::class, 'index'])->name('periode.index');
    Route::post('periode', [PeriodeController::class, 'store'])->name('periode.store');
    Route::get('periode/{periode}', [PeriodeController::class, 'show'])->name('periode.show');
    Route::post('periode/{periode}/tutup', [PeriodeController::class, 'tutup'])->name('periode.tutup');
    Route::get('periode/{periode}/rumah-belum-dicatat', [PeriodeController::class, 'rumahBelumDicatat'])->name('periode.rumah-belum-dicatat');

    // WA-06 Jadwal petugas (DELETE = batalkan)
    Route::post('jadwal/salin', [JadwalController::class, 'salin'])->name('jadwal.salin');
    Route::apiResource('jadwal', JadwalController::class)->parameters(['jadwal' => 'jadwal']);

    // Tugas petugas (verifikasi di Tahap 5)
    Route::get('tugas', [TugasController::class, 'index'])->name('tugas.index');
    Route::get('tugas/{tugas}', [TugasController::class, 'show'])->name('tugas.show');

    // WA-07 Absensi
    Route::get('absensi', [AbsensiController::class, 'index'])->name('absensi.index');
    Route::post('absensi/{absensi}/konfirmasi', [AbsensiController::class, 'konfirmasi'])->name('absensi.konfirmasi');

    // WA-09 Pencatatan jimpitan
    Route::get('pencatatan', [PencatatanController::class, 'index'])->name('pencatatan.index');
    Route::get('pencatatan/{pencatatan}', [PencatatanController::class, 'show'])->name('pencatatan.show');
    Route::post('pencatatan/{pencatatan}/batalkan', [PencatatanController::class, 'batalkan'])->name('pencatatan.batalkan');
    Route::post('pencatatan/{pencatatan}/selesaikan-konflik', [PencatatanController::class, 'selesaikanKonflik'])->name('pencatatan.selesaikan-konflik');

    // WA-13 Pengaturan & audit log
    Route::get('pengaturan', [PengaturanController::class, 'index'])->name('pengaturan.index');
    Route::put('pengaturan', [PengaturanController::class, 'update'])->name('pengaturan.update');
    Route::get('audit-log', [AuditLogController::class, 'index'])->name('audit-log.index');
});
