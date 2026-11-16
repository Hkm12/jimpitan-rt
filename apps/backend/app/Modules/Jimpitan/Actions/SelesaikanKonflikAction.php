<?php

namespace App\Modules\Jimpitan\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Jimpitan\Support\PenjagaKoreksi;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Admin memilih satu pencatatan yang berlaku untuk rumah+periode yang berkonflik (A-24).
 * Pencatatan lain (aktif/konflik) pada rumah+periode tersebut dibatalkan.
 */
final class SelesaikanKonflikAction
{
    public function __invoke(PencatatanJimpitan $terpilih, User $oleh, ?string $catatan): PencatatanJimpitan
    {
        return DB::transaction(function () use ($terpilih, $oleh, $catatan) {
            $semua = PencatatanJimpitan::query()->with(['periode', 'tugas'])
                ->where('periode_id', $terpilih->periode_id)
                ->where('rumah_id', $terpilih->rumah_id)
                ->whereIn('status_data', [StatusData::Aktif->value, StatusData::Konflik->value])
                ->lockForUpdate()
                ->get();

            $terpilih = $semua->firstWhere('id', $terpilih->id);
            if ($terpilih === null) {
                throw new AturanBisnisException('PENCATATAN_DIBATALKAN', 'Pencatatan yang dipilih sudah dibatalkan.');
            }
            if ($semua->where('status_data', StatusData::Konflik)->isEmpty()) {
                throw new AturanBisnisException('TIDAK_ADA_KONFLIK', 'Tidak ada konflik pada rumah dan periode ini.');
            }

            foreach ($semua as $p) {
                PenjagaKoreksi::pastikanBolehDikoreksi($p);
            }

            $alasan = 'Konflik diselesaikan Admin; yang berlaku: '.$terpilih->id.($catatan ? " ({$catatan})" : '');

            // Batalkan yang lain dulu agar partial unique index tidak terlanggar.
            foreach ($semua->where('id', '!=', $terpilih->id) as $lain) {
                $lain->forceFill([
                    'status_data' => StatusData::Dibatalkan,
                    'dibatalkan_oleh' => $oleh->id,
                    'dibatalkan_at' => now(),
                    'alasan_batal' => $alasan,
                ])->save();
            }
            $terpilih->forceFill(['status_data' => StatusData::Aktif])->save();

            AuditLogger::catat('pencatatan.selesaikan_konflik', $terpilih, null, [
                'dibatalkan' => $semua->where('id', '!=', $terpilih->id)->pluck('id')->values()->all(),
                'catatan' => $catatan,
            ], $oleh);

            return $terpilih;
        });
    }
}
