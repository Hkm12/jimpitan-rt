<?php

namespace App\Modules\Jimpitan\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Jimpitan\Support\PenjagaKoreksi;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/** Admin membatalkan pencatatan dengan alasan (A-27). Data tidak dihapus. */
final class BatalkanPencatatanAction
{
    public function __invoke(PencatatanJimpitan $pencatatan, string $alasan, User $oleh): PencatatanJimpitan
    {
        return DB::transaction(function () use ($pencatatan, $alasan, $oleh) {
            $pencatatan = PencatatanJimpitan::query()->with(['periode', 'tugas'])->lockForUpdate()->findOrFail($pencatatan->id);

            if ($pencatatan->status_data === StatusData::Dibatalkan) {
                throw new AturanBisnisException('PENCATATAN_DIBATALKAN', 'Pencatatan ini sudah dibatalkan.');
            }
            PenjagaKoreksi::pastikanBolehDikoreksi($pencatatan);

            $lama = $pencatatan->status_data->value;
            $pencatatan->forceFill([
                'status_data' => StatusData::Dibatalkan,
                'dibatalkan_oleh' => $oleh->id,
                'dibatalkan_at' => now(),
                'alasan_batal' => $alasan,
                'dibatalkan_via' => 'admin',
            ])->save();

            AuditLogger::catat('pencatatan.batal', $pencatatan, ['status_data' => $lama], ['status_data' => 'dibatalkan', 'alasan' => $alasan], $oleh);

            return $pencatatan;
        });
    }
}
