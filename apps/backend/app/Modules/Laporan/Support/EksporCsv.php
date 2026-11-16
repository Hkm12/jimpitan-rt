<?php

namespace App\Modules\Laporan\Support;

use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Ekspor laporan ke CSV yang langsung terbuka rapi di Excel berbahasa Indonesia:
 * UTF-8 dengan BOM dan pemisah titik koma.
 */
final class EksporCsv
{
    /**
     * @param  array<int, string>  $kolom
     * @param  iterable<array<int, mixed>>  $baris
     */
    public static function respon(string $namaBerkas, array $kolom, iterable $baris): StreamedResponse
    {
        return response()->streamDownload(function () use ($kolom, $baris) {
            $keluaran = fopen('php://output', 'w');
            fwrite($keluaran, "\xEF\xBB\xBF");
            fputcsv($keluaran, $kolom, ';', '"', '');
            foreach ($baris as $b) {
                fputcsv($keluaran, array_map(fn ($v) => self::amankan($v), $b), ';', '"', '');
            }
            fclose($keluaran);
        }, $namaBerkas, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Cegah formula injection di spreadsheet (=, +, -, @ di awal teks). */
    private static function amankan(mixed $nilai): mixed
    {
        if (is_string($nilai) && $nilai !== '' && in_array($nilai[0], ['=', '+', '-', '@'], true)) {
            return "'".$nilai;
        }

        return $nilai;
    }
}
