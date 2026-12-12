<?php

namespace App\Modules\Regu\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jadwal\Support\PenjagaTugas;
use App\Modules\Jadwal\Support\RekapTugas;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Regu\Models\SerahanRegu;
use App\Modules\Regu\Support\PenentuRegu;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Support\Facades\DB;

/**
 * Penyerahan bersama satu regu (desain terkunci 2026-12-08): tombol "Serahkan Regu" hanya bisa
 * ditekan bila SEMUA rumah wilayah regu sudah tercatat (dibayar atau KOSONG) dan tidak ada
 * konflik. Boleh ditekan anggota mana pun; seluruh tugas anggota yang belum diserahkan menjadi
 * "diserahkan" sekaligus dengan uang_diserahkan = total tercatat masing-masing (uang fisik
 * diserahkan bersama di rumah bendahara; selisih dicatat di level regu saat setoran diverifikasi).
 *
 * Aditif: alur serahkan per petugas (SerahkanTugasAction) tetap berlaku untuk klien lama;
 * anggota yang sudah menyerahkan sendiri dilewati (idempoten).
 */
final class SerahkanReguAction
{
    public function __invoke(TugasPetugas $tugasAcuan, Petugas $oleh): SerahanRegu
    {
        return DB::transaction(function () use ($tugasAcuan, $oleh) {
            $kunci = PenentuRegu::kunciDariTugas($tugasAcuan->loadMissing(['periode', 'jadwal']));
            $periode = $tugasAcuan->periode;
            $zona = $kunci['zona_id'] === null ? null : Zona::withTrashed()->find($kunci['zona_id']);

            $anggota = PenentuRegu::anggota($kunci['periode_id'], $kunci['tanggal'], $kunci['zona_id']);
            if ($anggota->isEmpty() || $anggota->doesntContain('petugas_id', $oleh->id)) {
                throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404);
            }

            // Tutup otomatis (2026-12-10): serahkan regu adalah kegiatan hari tugas; setelah
            // tugas acuan ditutup otomatis, seluruh penyerahan regu malam itu ditolak jelas.
            PenjagaTugas::pastikanBelumTutup($tugasAcuan);

            $status = PenentuRegu::statusSelesai($periode, $kunci['tanggal'], $zona);
            if ($status['jumlah_rumah'] === 0) {
                throw new AturanBisnisException('REGU_TANPA_RUMAH', 'Wilayah regu ini belum memiliki rumah aktif, jadi belum ada yang bisa diserahkan.');
            }
            if ($status['jumlah_konflik'] > 0) {
                throw new AturanBisnisException('REGU_ADA_KONFLIK', 'Masih ada pencatatan yang bentrok dan menunggu keputusan Admin. Regu belum bisa diserahkan.', 409, ['jumlah_konflik' => $status['jumlah_konflik']]);
            }
            if (! $status['selesai']) {
                throw new AturanBisnisException('REGU_BELUM_SELESAI', "Masih ada {$status['belum_ditarik']} rumah yang belum ditarik. Serahkan regu bisa dilakukan setelah semua rumah tercatat (dibayar atau kosong).", 409, ['belum_ditarik' => $status['belum_ditarik']]);
            }

            $belumPulang = [];
            $baruDiserahkan = [];
            foreach ($anggota as $tugas) {
                if (in_array($tugas->status, [StatusTugas::Diserahkan, StatusTugas::Diverifikasi], true)) {
                    continue; // sudah menyerahkan sendiri lewat alur lama — jangan diubah
                }
                if (! $tugas->status->bisaDiubahPetugas()) {
                    throw new AturanBisnisException('TUGAS_TERKUNCI', "Tugas {$tugas->petugas->user->nama} berstatus {$tugas->status->value} dan tidak dapat diserahkan.");
                }
                if ($tugas->jadwal->absensi?->waktu_pulang === null) {
                    $belumPulang[] = $tugas->petugas->user->nama;
                }
            }
            if ($belumPulang !== []) {
                throw new AturanBisnisException('ANGGOTA_BELUM_PULANG', 'Anggota berikut belum absen pulang: '.implode(', ', $belumPulang).'. Serahkan regu dilakukan setelah semua anggota absen pulang.', 409, ['belum_pulang' => $belumPulang]);
            }

            $terkunci = TugasPetugas::query()->whereIn('id', $anggota->pluck('id'))->lockForUpdate()->get()->keyBy('id');
            foreach ($anggota as $tugas) {
                $t = $terkunci[$tugas->id];
                if (! $t->status->bisaDiubahPetugas()) {
                    continue;
                }
                $rekap = RekapTugas::hitung($t);
                $t->fill([
                    'status' => StatusTugas::Diserahkan,
                    'jumlah_rumah' => $rekap['jumlah_rumah'],
                    'total_tercatat' => $rekap['total_diterima'],
                    'uang_diserahkan' => $rekap['total_diterima'],
                    'diserahkan_at' => now(),
                ])->save();
                $baruDiserahkan[] = $t->id;
            }

            $ringkasan = PenentuRegu::ringkasan($periode, $kunci['tanggal'], $zona);
            $terbaru = SerahanRegu::query()
                ->where('periode_id', $kunci['periode_id'])->whereDate('tanggal_tugas', $kunci['tanggal'])
                ->when($kunci['zona_id'], fn ($q) => $q->where('zona_id', $kunci['zona_id']), fn ($q) => $q->whereNull('zona_id'))
                ->orderByDesc('created_at')->first();

            if ($baruDiserahkan === [] && $terbaru !== null) {
                return $terbaru; // tekan ulang setelah semua sudah diserahkan: idempoten
            }

            $serahan = SerahanRegu::create([
                'periode_id' => $kunci['periode_id'],
                'tanggal_tugas' => $kunci['tanggal'],
                'zona_id' => $kunci['zona_id'],
                'diserahkan_oleh' => $oleh->id,
                'jumlah_tugas' => $anggota->count(),
                'total_tercatat' => $ringkasan['ringkasan']['total_diterima'],
            ]);

            AuditLogger::catat('regu.serahkan', $serahan, null, [
                'diserahkan_oleh' => $oleh->kode_petugas,
                'tugas_baru_diserahkan' => $baruDiserahkan,
                'jumlah_tugas' => $anggota->count(),
                'total_tercatat' => $serahan->total_tercatat,
            ]);

            return $serahan;
        });
    }

    /**
     * Serahan terbaru regu dari sebuah tugas acuan; bila regu ternyata sudah menyerahkan semua
     * tugasnya lewat alur lama (belum ada catatan serahan), buat catatannya sekarang agar foto
     * dokumentasi bisa ditempel. Dipakai endpoint foto.
     */
    public function serahanUntukFoto(TugasPetugas $tugasAcuan, Petugas $oleh): SerahanRegu
    {
        $kunci = PenentuRegu::kunciDariTugas($tugasAcuan->loadMissing(['periode', 'jadwal']));

        $terbaru = SerahanRegu::query()
            ->where('periode_id', $kunci['periode_id'])->whereDate('tanggal_tugas', $kunci['tanggal'])
            ->when($kunci['zona_id'], fn ($q) => $q->where('zona_id', $kunci['zona_id']), fn ($q) => $q->whereNull('zona_id'))
            ->orderByDesc('created_at')->first();
        if ($terbaru !== null) {
            return $terbaru;
        }

        $anggota = PenentuRegu::anggota($kunci['periode_id'], $kunci['tanggal'], $kunci['zona_id']);
        $semuaSerah = $anggota->isNotEmpty() && $anggota->every(fn (TugasPetugas $t) => in_array($t->status, [StatusTugas::Diserahkan, StatusTugas::Diverifikasi], true));
        if (! $semuaSerah) {
            throw new AturanBisnisException('REGU_BELUM_DISERAHKAN', 'Foto regu ditempel setelah regu diserahkan. Tekan "Serahkan Regu" terlebih dahulu.');
        }

        $zona = $kunci['zona_id'] === null ? null : Zona::withTrashed()->find($kunci['zona_id']);
        $ringkasan = PenentuRegu::ringkasan($tugasAcuan->periode, $kunci['tanggal'], $zona);

        return SerahanRegu::create([
            'periode_id' => $kunci['periode_id'],
            'tanggal_tugas' => $kunci['tanggal'],
            'zona_id' => $kunci['zona_id'],
            'diserahkan_oleh' => $oleh->id,
            'jumlah_tugas' => $anggota->count(),
            'total_tercatat' => $ringkasan['ringkasan']['total_diterima'],
        ]);
    }
}
