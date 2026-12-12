<?php

namespace App\Modules\Jimpitan\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Jimpitan\Models\PemutihanTunggakan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Pengguna\Models\User;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Support\Facades\DB;

/**
 * Memutihkan kekurangan jimpitan satu bulan rumah (keputusan admin/bendahara,
 * Ilham 2026-12-12). Nominal bawaan = seluruh kekurangan bulan tsb; nominal
 * yang diberikan tidak boleh melebihi kekurangan. Kekurangan dihitung dari
 * alokasi seluruh riwayat (PosisiBulanan::kekurangan), sehingga bulan yang
 * sudah tertutup kelebihan pembayaran bulan berikutnya tidak bisa diputihkan.
 * Tercatat di tabel pemutihan_tunggakan + audit log; riwayat tidak dihapus.
 */
final class PemutihanTunggakanAction
{
    public function __invoke(Rumah $rumah, int $tahun, int $bulan, ?int $nominal, string $alasan, User $oleh): PemutihanTunggakan
    {
        return DB::transaction(function () use ($rumah, $tahun, $bulan, $nominal, $alasan, $oleh) {
            // Kunci baris rumah agar dua pemutihan bersamaan tidak sama-sama
            // lolos validasi kekurangan yang sama.
            Rumah::query()->whereKey($rumah->id)->lockForUpdate()->first();

            $kekurangan = PosisiBulanan::kekurangan($rumah, $tahun, $bulan);
            if ($kekurangan <= 0) {
                throw new AturanBisnisException(
                    'TIDAK_ADA_KEKURANGAN',
                    "Rumah ini tidak mempunyai kekurangan pada bulan {$bulan}/{$tahun} yang dapat diputihkan.",
                    422,
                    ['kekurangan' => 0],
                );
            }

            $nominal ??= $kekurangan;
            if ($nominal > $kekurangan) {
                throw new AturanBisnisException(
                    'NOMINAL_MELEBIHI_KEKURANGAN',
                    'Nominal pemutihan '.number_format($nominal, 0, ',', '.').
                    ' melebihi kekurangan bulan '.$bulan.'/'.$tahun.' sebesar '.
                    number_format($kekurangan, 0, ',', '.').'.',
                    422,
                    ['kekurangan' => $kekurangan],
                );
            }

            $pemutihan = PemutihanTunggakan::create([
                'rumah_id' => $rumah->id,
                'tahun' => $tahun,
                'bulan' => $bulan,
                'nominal' => $nominal,
                'alasan' => trim($alasan),
                'admin_id' => $oleh->id,
            ]);

            AuditLogger::catat('lunas_bulanan.pemutihan', $pemutihan, [], [
                'rumah_id' => $rumah->id,
                'tahun' => $tahun,
                'bulan' => $bulan,
                'nominal' => $nominal,
                'alasan' => trim($alasan),
                'kekurangan_sebelumnya' => $kekurangan,
            ], $oleh);

            return $pemutihan;
        });
    }
}
