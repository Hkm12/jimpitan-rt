<?php

namespace App\Modules\Denda\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Support\Kehadiran;
use App\Modules\Denda\Models\DendaPetugas;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Menerbitkan denda tidak hadir (K-37, A-111) untuk setiap jadwal yang:
 *  - masih terjadwal (bukan dibatalkan) dan tugasnya tidak dibatalkan,
 *  - TIDAK memiliki kehadiran yang sah. Sejak desain 2026-12-08, absensi masuk saja tidak
 *    cukup: kehadiran sah = menarik minimal 1 rumah malam itu, atau dikonfirmasi manual
 *    oleh bendahara/Admin (lihat App\Modules\Absensi\Support\Kehadiran),
 *  - batas absensinya sudah lewat: tanggal tugas + 1 hari (A-88), jadi denda terbit mulai H+2,
 *  - tanggalnya >= pengaturan denda.berlaku_mulai (tidak berlaku mundur),
 *  - belum pernah didenda.
 * Idempoten: aman dijalankan berulang (scheduler harian & tombol di Web Admin).
 */
final class TerbitkanDendaAction
{
    /** @return array{diterbitkan: int, nominal: int} */
    public function __invoke(?User $oleh = null): array
    {
        $nominal = (int) DaftarPengaturan::ambil('denda.tidak_hadir');
        if ($nominal <= 0) {
            return ['diterbitkan' => 0, 'nominal' => 0];
        }

        $batas = WaktuServer::hariIni()->subDays(2)->toDateString();
        $mulai = DaftarPengaturan::ambil('denda.berlaku_mulai') ?? WaktuServer::hariIni()->toDateString();

        $jadwal = JadwalPetugas::query()
            ->with(['petugas.user', 'absensi', 'tugas'])
            ->where('status', StatusJadwal::Terjadwal->value)
            ->whereDate('tanggal_tugas', '<=', $batas)
            ->whereDate('tanggal_tugas', '>=', $mulai)
            ->whereDoesntHave('tugas', fn ($q) => $q->where('status', StatusTugas::Dibatalkan->value))
            ->whereNotExists(fn ($q) => $q->selectRaw('1')->from('denda_petugas as d')->whereColumn('d.jadwal_id', 'jadwal_petugas.id'))
            ->orderBy('tanggal_tugas')
            ->get()
            // Kehadiran sah menyingkirkan kandidat: tanpa absensi = tidak hadir; absensi dengan
            // 0 penarikan tanpa konfirmasi manual = tetap tidak hadir (aturan 2026-12-08).
            ->filter(fn (JadwalPetugas $j) => $j->absensi === null || ! Kehadiran::sah($j->absensi));

        $jumlah = 0;
        foreach ($jadwal as $j) {
            DB::transaction(function () use ($j, $nominal, $oleh, &$jumlah) {
                $denda = DendaPetugas::query()->firstOrCreate(['jadwal_id' => $j->id], [
                    'petugas_id' => $j->petugas_id,
                    'periode_id' => $j->periode_id,
                    'tanggal_tugas' => $j->tanggal_tugas->toDateString(),
                    'nominal' => $nominal,
                ]);
                if ($denda->wasRecentlyCreated) {
                    $jumlah++;
                    AuditLogger::catat('denda.terbit', $denda, null, [
                        'petugas' => $j->petugas->kode_petugas, 'tanggal_tugas' => $j->tanggal_tugas->toDateString(), 'nominal' => $nominal,
                    ], $oleh);
                }
            });
        }

        return ['diterbitkan' => $jumlah, 'nominal' => $nominal];
    }
}
