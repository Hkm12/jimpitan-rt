<?php

namespace App\Modules\Periode\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Enums\StatusPeriode;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Illuminate\Support\Facades\DB;

/**
 * Menutup periode (A-12): hanya bila semua tugas sudah diverifikasi/dibatalkan/ditutup-otomatis
 * dan tidak ada konflik. Setelah ditutup, pencatatan & absensi baru ditolak.
 * Tugas berstatus Ditutup (penutupan otomatis Sabtu 24:00, 2026-12-10) adalah status akhir:
 * ia tidak pernah diserahkan sehingga tidak akan pernah diverifikasi — memperlakukannya
 * sebagai penghalang akan membuat periode berisi tugas seperti itu mustahil ditutup.
 */
final class TutupPeriodeAction
{
    public function __invoke(PeriodeJimpitan $periode, User $oleh): PeriodeJimpitan
    {
        return DB::transaction(function () use ($periode, $oleh) {
            $periode = PeriodeJimpitan::query()->lockForUpdate()->findOrFail($periode->id);

            if (! $periode->dibuka()) {
                throw new AturanBisnisException('PERIODE_DITUTUP', "Periode {$periode->kode} sudah ditutup.");
            }

            $tugasBelumSelesai = $periode->tugas()
                ->whereNotIn('status', [StatusTugas::Diverifikasi->value, StatusTugas::Dibatalkan->value, StatusTugas::Ditutup->value])
                ->count();
            if ($tugasBelumSelesai > 0) {
                throw new AturanBisnisException(
                    'TUGAS_BELUM_DIVERIFIKASI',
                    "Masih ada {$tugasBelumSelesai} tugas yang belum diverifikasi atau dibatalkan.",
                    detail: ['jumlah_tugas' => $tugasBelumSelesai],
                );
            }

            $konflik = PencatatanJimpitan::query()->where('periode_id', $periode->id)
                ->where('status_data', StatusData::Konflik->value)->count();
            if ($konflik > 0) {
                throw new AturanBisnisException(
                    'MASIH_ADA_KONFLIK',
                    "Masih ada {$konflik} pencatatan konflik yang belum diselesaikan.",
                    detail: ['jumlah_konflik' => $konflik],
                );
            }

            $periode->forceFill([
                'status' => StatusPeriode::Ditutup,
                'ditutup_oleh' => $oleh->id,
                'ditutup_at' => now(),
            ])->save();
            AuditLogger::catat('periode.tutup', $periode, ['status' => 'dibuka'], ['status' => 'ditutup'], $oleh);

            return $periode;
        });
    }
}
