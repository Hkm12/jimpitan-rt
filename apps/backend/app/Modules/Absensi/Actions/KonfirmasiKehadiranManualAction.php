<?php

namespace App\Modules\Absensi\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Konfirmasi kehadiran manual (desain terkunci 2026-12-08): bendahara/Admin menyatakan seorang
 * petugas benar hadir pada malam tugasnya walau tidak menarik satu rumah pun (0 penarikan) —
 * dikonfirmasi saat kumpul setor di rumah bendahara, di hadapan regunya. Dengan konfirmasi ini
 * petugas dihitung hadir sehingga tidak terkena denda tidak hadir. Tercatat di audit log.
 *
 * Catatan: bila denda untuk jadwal ini SUDAH terbit sebelum konfirmasi, denda tidak otomatis
 * gugur — Admin membebaskannya lewat alur bebaskan denda yang sudah ada.
 */
final class KonfirmasiKehadiranManualAction
{
    public function __invoke(AbsensiPetugas $absensi, User $admin, string $catatan): AbsensiPetugas
    {
        return DB::transaction(function () use ($absensi, $admin, $catatan) {
            $absensi = AbsensiPetugas::query()->lockForUpdate()->findOrFail($absensi->id);

            if ($absensi->konfirmasi_manual_at !== null) {
                throw new AturanBisnisException('SUDAH_DIKONFIRMASI', 'Kehadiran petugas ini sudah pernah dikonfirmasi manual.');
            }

            $absensi->forceFill([
                'konfirmasi_manual_at' => now(),
                'konfirmasi_manual_oleh' => $admin->id,
                'konfirmasi_manual_catatan' => $catatan,
            ])->save();

            AuditLogger::catat('absensi.konfirmasi_manual', $absensi, null, [
                'petugas_id' => $absensi->petugas_id,
                'jadwal_id' => $absensi->jadwal_id,
                'catatan' => $catatan,
            ], $admin);

            return $absensi;
        });
    }
}
