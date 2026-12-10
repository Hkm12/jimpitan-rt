<?php

namespace App\Modules\Jadwal\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Support\KalenderBulanan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Actions\BuatPeriodeAction;
use Illuminate\Support\Facades\DB;

/**
 * Wizard "Jadwalkan 1 Bulan" (desain 2026-12-10): satu kali generate untuk satu bulan —
 * periode mingguan + jadwal + tugas untuk semua Sabtu yang diisi admin, memakai ulang
 * BuatPeriodeAction & BuatJadwalAction persis seperti pengisian satu-satu.
 *
 * Pola massal-aman (preseden SalinJadwalAction): tiap jadwal dibuat dalam transaksinya
 * sendiri; yang gagal penjagaan DILEWATI dan dilaporkan, tidak menggagalkan item lain.
 * Perbedaan dari salin: (1) periode ditutup melempar per Sabtu, bukan menggagalkan bulan;
 * (2) TIDAK ada push "jadwal dibuat" (keputusan Ilham: petugas hanya diingatkan pada
 * hari tugasnya pukul 08:00 lewat jimpitan:ingatkan-tugas); (3) audit per jadwal ditekan,
 * diganti satu audit ringkasan `jadwal.bulanan`.
 */
final class GenerateJadwalBulananAction
{
    public function __construct(
        private readonly BuatPeriodeAction $buatPeriode,
        private readonly BuatJadwalAction $buatJadwal,
    ) {}

    /**
     * @param  array<int, array{tanggal: string, zona_id: string, petugas_ids: array<int, string>}>  $pilihan
     * @return array{bulan: string, dibuat: array<int, array{tanggal: string, zona_id: string, petugas_id: string}>, dilewati: array<int, array{tanggal: string, zona_id: ?string, petugas_id: ?string, kode: string, alasan: string}>, periode_baru: int, periode_dipakai_ulang: int}
     */
    public function __invoke(string $bulan, ?string $jamMulai, ?string $jamSelesai, array $pilihan, User $oleh): array
    {
        [$tahun, $bulanKe] = array_map('intval', explode('-', $bulan));
        $hariIni = WaktuServer::hariIni();

        if (sprintf('%04d-%02d', $tahun, $bulanKe) < $hariIni->format('Y-m')) {
            throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                ['bulan' => ['Wizard hanya melayani bulan berjalan dan bulan mendatang.']]);
        }

        // Kelompokkan pilihan per tanggal; sel kosong (tanpa petugas) tidak membuat apa pun.
        $perTanggal = [];
        foreach ($pilihan as $sel) {
            foreach ($sel['petugas_ids'] as $petugasId) {
                $perTanggal[$sel['tanggal']][] = ['zona_id' => $sel['zona_id'], 'petugas_id' => $petugasId];
            }
        }

        $dibuat = [];
        $dilewati = [];
        $periodeBaru = 0;
        $periodeDipakai = 0;

        foreach (KalenderBulanan::sabtuDalamBulan($tahun, $bulanKe) as $sabtu) {
            $tanggal = $sabtu->toDateString();
            $item = $perTanggal[$tanggal] ?? [];
            if ($item === []) {
                continue; // Sabtu kosong = libur: tidak membuat periode/jadwal apa pun.
            }

            if ($tanggal < $hariIni->toDateString()) {
                foreach ($item as $i) {
                    $dilewati[] = [...$i, 'tanggal' => $tanggal, 'kode' => 'SUDAH_LEWAT',
                        'alasan' => 'Tanggal tugas sudah lewat.'];
                }

                continue;
            }

            ['periode' => $periode, 'baru' => $baru] = ($this->buatPeriode)($sabtu);
            $baru ? $periodeBaru++ : $periodeDipakai++;

            if (! $periode->dibuka()) {
                foreach ($item as $i) {
                    $dilewati[] = [...$i, 'tanggal' => $tanggal, 'kode' => 'PERIODE_DITUTUP',
                        'alasan' => "Periode {$periode->kode} sudah ditutup."];
                }

                continue;
            }

            foreach ($item as $i) {
                $petugas = Petugas::query()->with('user')->find($i['petugas_id']);
                if ($petugas === null) {
                    $dilewati[] = [...$i, 'tanggal' => $tanggal, 'kode' => 'PETUGAS_TIDAK_DITEMUKAN',
                        'alasan' => 'Petugas tidak ditemukan.'];

                    continue;
                }
                // Pool wizard = penempatan zona permanen (Kunci Zona): petugas hanya bisa
                // dijadwalkan wizard di kolom zonanya sendiri.
                if ($petugas->zona_id !== $i['zona_id']) {
                    $dilewati[] = [...$i, 'tanggal' => $tanggal, 'kode' => 'BUKAN_POOL_ZONA',
                        'alasan' => "Petugas {$petugas->kode_petugas} bukan anggota pool zona ini."];

                    continue;
                }

                try {
                    DB::transaction(fn () => ($this->buatJadwal)([
                        'periode_id' => $periode->id,
                        'petugas_id' => $petugas->id,
                        'tanggal_tugas' => $tanggal,
                        'jam_mulai' => $jamMulai,
                        'jam_selesai' => $jamSelesai,
                        'zona_id' => $i['zona_id'],
                    ], $oleh, catatAudit: false, beriTahu: false));
                    $dibuat[] = [...$i, 'tanggal' => $tanggal];
                } catch (AturanBisnisException $e) {
                    $dilewati[] = [...$i, 'tanggal' => $tanggal, 'kode' => $e->kode, 'alasan' => $e->getMessage()];
                }
            }
        }

        AuditLogger::catat('jadwal.bulanan', 'periode_jimpitan', null, [
            'bulan' => $bulan,
            'dibuat' => count($dibuat),
            'dilewati' => count($dilewati),
            'periode_baru' => $periodeBaru,
            'periode_dipakai_ulang' => $periodeDipakai,
        ], $oleh);

        return [
            'bulan' => $bulan,
            'dibuat' => $dibuat,
            'dilewati' => $dilewati,
            'periode_baru' => $periodeBaru,
            'periode_dipakai_ulang' => $periodeDipakai,
        ];
    }
}
