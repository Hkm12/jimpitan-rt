<?php

namespace App\Modules\Jimpitan\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Jimpitan\Models\VerifikasiLunasBulanan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Pengguna\Models\User;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Support\Facades\DB;

/**
 * Mengesahkan status lunas jimpitan bulanan sebuah rumah (keputusan admin).
 *
 * Hanya rumah yang posisi hitungannya sudah mencapai target bulan tsb yang dapat disahkan.
 * Idempoten: bila bulan itu sudah pernah disahkan, catatan yang ada dikembalikan apa adanya.
 */
final class VerifikasiLunasBulananAction
{
    public function __invoke(Rumah $rumah, int $tahun, int $bulan, ?string $catatan, User $oleh): VerifikasiLunasBulanan
    {
        return DB::transaction(function () use ($rumah, $tahun, $bulan, $catatan, $oleh) {
            $ada = VerifikasiLunasBulanan::query()
                ->where('rumah_id', $rumah->id)->where('tahun', $tahun)->where('bulan', $bulan)
                ->first();
            if ($ada !== null) {
                return $ada;
            }

            $posisi = PosisiBulanan::hitung($rumah, $tahun, $bulan);
            if (! $posisi['mencapai_target']) {
                throw new AturanBisnisException(
                    'BELUM_MENCAPAI_TARGET',
                    "Rumah ini belum mencapai target bulan {$bulan}/{$tahun}: total ".number_format($posisi['total'], 0, ',', '.').
                    ' dari target '.number_format($posisi['target'], 0, ',', '.').'.',
                    422,
                    ['total' => $posisi['total'], 'target' => $posisi['target']],
                );
            }

            $verifikasi = VerifikasiLunasBulanan::create([
                'rumah_id' => $rumah->id,
                'tahun' => $tahun,
                'bulan' => $bulan,
                'admin_id' => $oleh->id,
                'catatan' => blank($catatan) ? null : trim($catatan),
            ]);

            AuditLogger::catat('lunas_bulanan.verifikasi', $verifikasi, [], [
                'rumah_id' => $rumah->id,
                'tahun' => $tahun,
                'bulan' => $bulan,
                'total' => $posisi['total'],
                'target' => $posisi['target'],
            ]);

            return $verifikasi;
        });
    }
}
