<?php

namespace App\Modules\Jimpitan\Support;

use App\Modules\Jimpitan\Enums\MetodeInput;
use App\Modules\Jimpitan\Enums\StatusPencatatan;

/**
 * Aturan status vs nominal (A-21, A-22) dan catatan wajib (A-23).
 * Sama persis dengan CHECK constraint di database; di sini agar pesan galat jelas bagi petugas.
 */
final class AturanPencatatan
{
    /**
     * @return array<string, array<int, string>> galat per field; kosong = valid
     */
    public static function periksa(StatusPencatatan $status, int $tagihan, int $diterima, MetodeInput $metode, ?string $catatan): array
    {
        $galat = [];

        $statusCocok = match ($status) {
            StatusPencatatan::Terkumpul => $diterima >= $tagihan,
            StatusPencatatan::Sebagian => $diterima > 0 && $diterima < $tagihan,
            StatusPencatatan::BelumBayar, StatusPencatatan::TidakAdaPenghuni => $diterima === 0,
        };
        if (! $statusCocok) {
            $galat['status'][] = match ($status) {
                StatusPencatatan::Terkumpul => 'Status terkumpul hanya jika nominal diterima minimal sebesar tagihan.',
                StatusPencatatan::Sebagian => 'Status sebagian hanya jika nominal diterima lebih dari 0 dan kurang dari tagihan.',
                default => 'Status belum bayar / tidak ada penghuni harus bernominal 0.',
            };
        }

        $catatanKosong = trim((string) $catatan) === '';
        $wajibCatatan = $metode === MetodeInput::Manual
            || ($diterima !== $tagihan && ! $status->wajibNol());
        if ($wajibCatatan && $catatanKosong) {
            $galat['catatan'][] = $metode === MetodeInput::Manual
                ? 'Catatan wajib diisi untuk pencatatan tanpa scan QR.'
                : 'Catatan wajib diisi karena nominal diterima berbeda dari tagihan.';
        }

        return $galat;
    }

    /** Status yang disarankan dari nominal (dipakai aplikasi; petugas memilih untuk nilai 0). */
    public static function sarankanStatus(int $tagihan, int $diterima): StatusPencatatan
    {
        return match (true) {
            $diterima >= $tagihan && $diterima > 0, $tagihan === 0 => StatusPencatatan::Terkumpul,
            $diterima > 0 => StatusPencatatan::Sebagian,
            default => StatusPencatatan::BelumBayar,
        };
    }
}
