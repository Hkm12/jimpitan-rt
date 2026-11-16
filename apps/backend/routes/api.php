<?php

use App\Core\Http\Controllers\UmumController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 — prefix /api/v1 (docs/05-api-konvensi.md)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {
    Route::get('waktu-server', [UmumController::class, 'waktuServer'])->name('umum.waktu-server');
    Route::get('health', [UmumController::class, 'health'])->name('umum.health');

    Route::prefix('admin')->name('admin.')->group(base_path('routes/api/v1/admin.php'));
    Route::prefix('mobile')->name('mobile.')->group(base_path('routes/api/v1/mobile.php'));
});
