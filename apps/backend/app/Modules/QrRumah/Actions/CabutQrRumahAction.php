<?php

namespace App\Modules\QrRumah\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Pengguna\Models\User;
use App\Modules\QrRumah\Enums\StatusQr;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;

/** Mencabut QR aktif sebuah rumah, jika ada (A-51). */
final class CabutQrRumahAction
{
    public function __invoke(Rumah $rumah, string $alasan, User $oleh): ?QrRumah
    {
        $qr = QrRumah::query()
            ->where('rumah_id', $rumah->id)
            ->where('status', StatusQr::Aktif->value)
            ->lockForUpdate()
            ->first();

        return $qr === null ? null : $this->cabut($qr, $alasan, $oleh);
    }

    public function cabut(QrRumah $qr, string $alasan, User $oleh): QrRumah
    {
        if ($qr->status === StatusQr::Dicabut) {
            return $qr;
        }

        $qr->forceFill([
            'status' => StatusQr::Dicabut,
            'dicabut_at' => now(),
            'dicabut_oleh' => $oleh->id,
            'alasan_cabut' => $alasan,
        ])->save();

        AuditLogger::catat('qr.cabut', $qr, null, ['rumah_id' => $qr->rumah_id, 'versi' => $qr->versi, 'alasan' => $alasan], $oleh);

        return $qr;
    }
}
