<?php

namespace App\Modules\QrRumah\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Pengguna\Models\User;
use App\Modules\QrRumah\Enums\StatusQr;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\QrRumah\Support\PembuatTokenQr;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Support\Facades\DB;

/**
 * Membuat QR baru untuk rumah. QR aktif sebelumnya (jika ada) dicabut lebih dulu,
 * sehingga selalu maksimal satu QR aktif (A-51).
 */
final class BuatQrRumahAction
{
    public function __construct(private readonly CabutQrRumahAction $cabutQr) {}

    public function __invoke(Rumah $rumah, User $oleh, ?string $alasanGanti = null): QrRumah
    {
        return DB::transaction(function () use ($rumah, $oleh, $alasanGanti) {
            Rumah::query()->whereKey($rumah->id)->lockForUpdate()->first();

            if ($rumah->status_hunian === StatusHunian::TidakAktif) {
                throw new AturanBisnisException('RUMAH_TIDAK_AKTIF', "Rumah {$rumah->kode_rumah} berstatus tidak aktif, QR tidak dapat dibuat.");
            }

            ($this->cabutQr)($rumah, $alasanGanti ?: 'Diganti dengan QR baru', $oleh);

            $versi = (int) QrRumah::query()->where('rumah_id', $rumah->id)->max('versi') + 1;

            $qr = QrRumah::create([
                'rumah_id' => $rumah->id,
                'token' => PembuatTokenQr::buat(),
                'versi' => $versi,
                'status' => StatusQr::Aktif,
                'dibuat_oleh' => $oleh->id,
            ]);

            // Token tidak dicatat di audit log.
            AuditLogger::catat('qr.buat', $qr, null, ['rumah_id' => $rumah->id, 'versi' => $versi], $oleh);

            return $qr;
        });
    }
}
