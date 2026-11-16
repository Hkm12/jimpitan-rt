<?php

use App\Core\Http\Controllers\UmumController;
use App\Modules\Auth\Http\Controllers\MobileAuthController;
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

    // Tahap 2: sync pull/push, absensi, tugas.
});
