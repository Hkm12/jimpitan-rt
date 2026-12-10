<?php

namespace App\Modules\Regu\Support;

use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Support\BulanPenarikan;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;

/**
 * "Zona Saya" petugas (desain 2026-12-08): posisi jimpitan bulanan rumah-rumah di zona
 * regu petugas sendiri, untuk menjawab pertanyaan warga ("sudah bayar berapa, kurang
 * berapa"). ATURAN DATA Ilham: hanya angka RESMI — pencatatan yang tugasnya sudah
 * diverifikasi Admin/bendahara. Penarikan yang belum diverifikasi TIDAK masuk hitungan,
 * dan zona petugas lain tidak pernah terlihat (penegakan di server, bukan tampilan).
 */
final class ZonaSaya
{
    /**
     * Zona regu petugas: zona pada jadwal tugas terbarunya (tugas tidak dibatalkan).
     * Null bila petugas belum pernah terjadwal atau jadwal terbarunya tanpa zona.
     */
    public static function zonaPetugas(Petugas $petugas): ?Zona
    {
        $tugas = TugasPetugas::query()->with('jadwal.zona')
            ->where('petugas_id', $petugas->id)
            ->where('status', '!=', StatusTugas::Dibatalkan->value)
            ->whereHas('jadwal')
            ->get()
            ->sortByDesc(fn (TugasPetugas $t) => $t->jadwal->tanggal_tugas->toDateString())
            ->first();

        return $tugas?->jadwal?->zona;
    }

    /**
     * Tanggal penarikan terverifikasi terakhir yang masuk hitungan zona ini
     * (tanggal tugas dari pencatatan aktif pada tugas berstatus diverifikasi).
     * Null bila belum ada satu pun penarikan terverifikasi di zona ini.
     */
    public static function dataResmiSampai(string $zonaId): ?string
    {
        $tanggal = PencatatanJimpitan::query()
            ->join('tugas_petugas as tp', 'tp.id', '=', 'pencatatan_jimpitan.tugas_id')
            ->join('jadwal_petugas as jp', 'jp.id', '=', 'tp.jadwal_id')
            ->join('rumah as r', 'r.id', '=', 'pencatatan_jimpitan.rumah_id')
            ->where('r.zona_id', $zonaId)
            ->where('pencatatan_jimpitan.status_data', StatusData::Aktif->value)
            ->where('tp.status', StatusTugas::Diverifikasi->value)
            ->max('jp.tanggal_tugas');

        return $tanggal === null ? null : CarbonImmutable::parse($tanggal)->toDateString();
    }

    /**
     * Riwayat pembayaran satu rumah pada bulan kalender yang diminta (atribusi bulan dari
     * HARI SABTU periode — aturan Sabtu, sama seperti PosisiBulanan) — HANYA yang
     * terverifikasi, urut minggu.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function riwayatBulanan(Rumah $rumah, int $tahun, int $bulan): array
    {
        $rentang = BulanPenarikan::rentangTanggalMulai($tahun, $bulan);

        return PencatatanJimpitan::query()
            ->with(['petugas.user', 'periode', 'tugas.jadwal'])
            ->where('rumah_id', $rumah->id)
            ->where('status_data', StatusData::Aktif->value)
            ->whereHas('tugas', fn ($q) => $q->where('status', StatusTugas::Diverifikasi->value))
            ->whereHas('periode', fn ($q) => $q
                ->whereDate('tanggal_mulai', '>=', $rentang['mulai'])
                ->whereDate('tanggal_mulai', '<', $rentang['akhir']))
            ->get()
            ->sortBy(fn (PencatatanJimpitan $p) => $p->periode->tanggal_mulai->toDateString())
            ->map(fn (PencatatanJimpitan $p) => [
                'id' => $p->id,
                'periode' => [
                    'id' => $p->periode->id,
                    'kode' => $p->periode->kode,
                    'tanggal_mulai' => $p->periode->tanggal_mulai->toDateString(),
                    'tanggal_selesai' => $p->periode->tanggal_selesai->toDateString(),
                ],
                'tanggal_tugas' => $p->tugas?->jadwal?->tanggal_tugas?->toDateString(),
                'status' => $p->status->value,
                'nominal_tagihan' => $p->nominal_tagihan,
                'nominal_diterima' => $p->nominal_diterima,
                'petugas' => $p->petugas === null ? null : [
                    'id' => $p->petugas->id,
                    'kode_petugas' => $p->petugas->kode_petugas,
                    'nama' => $p->petugas->user?->nama,
                ],
            ])
            ->values()
            ->all();
    }
}
