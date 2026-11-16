<?php

namespace App\Core\Http\Controllers;

use Illuminate\Http\Request;

/**
 * Base controller untuk semua modul.
 */
abstract class Controller
{
    protected const PER_HALAMAN_DEFAULT = 25;

    protected const PER_HALAMAN_MAKS = 100;

    /** Membaca ?per_halaman= dengan batas maksimal (docs/05-api-konvensi.md §4). */
    protected function perHalaman(Request $request): int
    {
        $nilai = (int) $request->query('per_halaman', (string) self::PER_HALAMAN_DEFAULT);

        return max(1, min($nilai, self::PER_HALAMAN_MAKS));
    }

    protected function halaman(Request $request): int
    {
        return max(1, (int) $request->query('halaman', '1'));
    }
}
