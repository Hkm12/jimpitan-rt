<?php

use App\Modules\Audit\Http\Controllers\AuditLogController;
use App\Modules\Auth\Http\Controllers\AdminAuthController;
use App\Modules\Pengaturan\Http\Controllers\PengaturanController;
use App\Modules\Pengguna\Http\Controllers\PerangkatController;
use App\Modules\Pengguna\Http\Controllers\PetugasController;
use App\Modules\Pengguna\Http\Controllers\SuperAdminController;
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

    // WA-13 Pengaturan & audit log
    Route::get('pengaturan', [PengaturanController::class, 'index'])->name('pengaturan.index');
    Route::put('pengaturan', [PengaturanController::class, 'update'])->name('pengaturan.update');
    Route::get('audit-log', [AuditLogController::class, 'index'])->name('audit-log.index');
});
