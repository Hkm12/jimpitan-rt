<?php

namespace App\Modules\Rumah\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Support\WaktuServer;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use App\Modules\Pengguna\Models\User;
use App\Modules\QrRumah\Actions\CabutQrRumahAction;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\RiwayatNominalRumah;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * Membuat / mengubah rumah. Setiap perubahan nominal_default dicatat di riwayat (R-09).
 * Rumah yang dijadikan tidak_aktif otomatis dicabut QR aktifnya.
 */
final class SimpanRumahAction
{
    public function __construct(private readonly CabutQrRumahAction $cabutQr) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function __invoke(?Rumah $rumah, array $data, User $oleh): Rumah
    {
        return DB::transaction(function () use ($rumah, $data, $oleh) {
            $alasan = Arr::pull($data, 'alasan_perubahan_nominal');
            $baru = $rumah === null;

            if ($baru) {
                $data['nominal_default'] ??= (int) DaftarPengaturan::ambil('jimpitan.nominal_default');
                $rumah = new Rumah;
            }

            $sebelum = $rumah->getOriginal();
            $nominalLama = $baru ? null : $rumah->nominal_default;
            $rumah->fill($data)->save();

            if ($baru || $rumah->wasChanged('nominal_default')) {
                RiwayatNominalRumah::create([
                    'rumah_id' => $rumah->id,
                    'nominal_lama' => $nominalLama,
                    'nominal_baru' => $rumah->nominal_default,
                    'berlaku_mulai' => WaktuServer::hariIni()->toDateString(),
                    'alasan' => $alasan ?? ($baru ? 'Nominal awal' : null),
                    'diubah_oleh' => $oleh->id,
                ]);
            }

            if ($baru) {
                AuditLogger::catat('rumah.buat', $rumah, null, $rumah->toArray(), $oleh);
            } else {
                AuditLogger::catatPerubahan('rumah.ubah', $rumah, $sebelum);
            }

            if ($rumah->wasChanged('status_hunian') && $rumah->status_hunian === StatusHunian::TidakAktif) {
                ($this->cabutQr)($rumah, 'Rumah dinonaktifkan', $oleh);
            }

            return $rumah;
        });
    }
}
