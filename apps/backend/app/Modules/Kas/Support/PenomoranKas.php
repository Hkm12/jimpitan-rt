<?php

namespace App\Modules\Kas\Support;

use App\Modules\Kas\Enums\JenisKas;
use Illuminate\Support\Facades\DB;

/**
 * Nomor transaksi berurutan per jenis per tahun: KM-2026-000001 / KK-2026-000001.
 * Memakai advisory lock transaksi agar dua transaksi bersamaan tidak mendapat nomor sama.
 * Harus dipanggil di dalam transaksi database.
 */
final class PenomoranKas
{
    public static function berikutnya(JenisKas $jenis, string $tanggal): string
    {
        $tahun = substr($tanggal, 0, 4);
        $prefix = "{$jenis->prefixNomor()}-{$tahun}-";

        DB::select('SELECT pg_advisory_xact_lock(hashtext(?))', ['kas_nomor:'.$prefix]);

        $terakhir = DB::table('kas_transaksi')
            ->where('nomor', 'like', $prefix.'%')
            ->max(DB::raw('CAST(substring(nomor from '.(strlen($prefix) + 1).') AS INTEGER)'));

        return $prefix.str_pad((string) ((int) $terakhir + 1), 6, '0', STR_PAD_LEFT);
    }
}
