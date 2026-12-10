<?php

namespace App\Modules\Notifikasi\Support;

use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Notifikasi\Contracts\PengirimPush;
use App\Modules\Pengguna\Models\Perangkat;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Memberi tahu petugas lewat push setiap jadwalnya dibuat atau diubah Admin.
 *
 * Dipanggil di akhir action jadwal (di dalam transaksi yang sama, BUKAN afterCommit/queue
 * agar perilakunya pasti dan mudah diuji): pengirim tidak pernah melempar pengecualian dan
 * kelas ini menelan semua galat, jadi notifikasi tidak mungkin menggagalkan penyimpanan jadwal.
 */
final class PemberitahuJadwal
{
    public function __construct(private readonly PengirimPush $pengirim) {}

    public function jadwalDibuat(JadwalPetugas $jadwal): void
    {
        $this->kirim($jadwal, 'Jadwal jimpitan baru', 'Anda dijadwalkan bertugas');
    }

    public function jadwalDiubah(JadwalPetugas $jadwal): void
    {
        $this->kirim($jadwal, 'Jadwal jimpitan diubah', 'Jadwal tugas Anda diubah menjadi');
    }

    /**
     * Pengingat hari-H (keputusan Ilham 2026-12-10): dikirim perintah terjadwal Sabtu
     * 08:00 hanya kepada petugas yang bertugas hari itu — satu-satunya push penjadwalan
     * untuk jadwal hasil wizard bulanan, dan pengingat untuk semua jadwal Sabtu.
     */
    public function pengingatTugasHariIni(JadwalPetugas $jadwal): void
    {
        $this->kirim($jadwal, 'Pengingat tugas jimpitan hari ini', 'Hari ini Anda bertugas jimpitan', 'pengingat_tugas');
    }

    private function kirim(JadwalPetugas $jadwal, string $judul, string $awalanIsi, string $jenis = 'jadwal'): void
    {
        try {
            if (! $this->pengirim->aktif()) {
                return;
            }

            $jadwal->loadMissing(['petugas', 'zona', 'tugas']);
            $petugas = $jadwal->petugas;
            if ($petugas === null) {
                return;
            }

            $perangkat = Perangkat::query()
                ->where('user_id', $petugas->user_id)
                ->aktif()
                ->whereNotNull('fcm_token')
                ->get();
            if ($perangkat->isEmpty()) {
                return;
            }

            $tanggal = CarbonImmutable::instance($jadwal->tanggal_tugas)
                ->setTimezone(WaktuServer::zona())
                ->locale('id')
                ->isoFormat('dddd, D MMMM YYYY');
            $jam = $jadwal->jam_mulai === null
                ? ''
                : ' pukul '.substr((string) $jadwal->jam_mulai, 0, 5).($jadwal->jam_selesai === null ? '' : '–'.substr((string) $jadwal->jam_selesai, 0, 5));
            $zona = $jadwal->zona === null ? '' : ' di '.$jadwal->zona->nama;
            $isi = "{$awalanIsi} {$tanggal}{$jam}{$zona}. Ketuk untuk melihat tugas Anda.";

            $data = [
                'jenis' => $jenis,
                'jadwal_id' => $jadwal->id,
                'tugas_id' => $jadwal->tugas?->id ?? '',
                'tanggal_tugas' => $jadwal->tanggal_tugas->format('Y-m-d'),
            ];
            foreach ($perangkat as $p) {
                $this->pengirim->kirimKePerangkat($p, $judul, $isi, $data);
            }
        } catch (Throwable $e) {
            Log::warning('Pemberitahuan jadwal gagal: '.$e->getMessage());
        }
    }
}
