<?php

namespace App\Modules\Kas\Support;

use App\Modules\Kas\Enums\StatusKas;
use Illuminate\Support\Facades\DB;

/** Saldo dihitung dari transaksi terverifikasi, tidak disimpan (A-36). */
final class SaldoKas
{
    /**
     * @param  string|null  $sampaiTanggal  inklusif (Y-m-d); null = semua
     * @param  string|null  $sebelumTanggal  eksklusif (Y-m-d) — untuk saldo awal laporan
     * @return array{total_masuk: int, total_keluar: int, saldo: int}
     */
    public static function hitung(?string $sampaiTanggal = null, ?string $sebelumTanggal = null): array
    {
        $baris = DB::table('kas_transaksi')
            ->where('status', StatusKas::Diverifikasi->value)
            ->when($sampaiTanggal, fn ($q) => $q->where('tanggal', '<=', $sampaiTanggal))
            ->when($sebelumTanggal, fn ($q) => $q->where('tanggal', '<', $sebelumTanggal))
            ->selectRaw("coalesce(sum(nominal) FILTER (WHERE jenis = 'masuk'), 0) AS masuk")
            ->selectRaw("coalesce(sum(nominal) FILTER (WHERE jenis = 'keluar'), 0) AS keluar")
            ->first();

        return [
            'total_masuk' => (int) $baris->masuk,
            'total_keluar' => (int) $baris->keluar,
            'saldo' => (int) $baris->masuk - (int) $baris->keluar,
        ];
    }
}
