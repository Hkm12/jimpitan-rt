<?php

namespace App\Modules\Jimpitan\Support;

use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Enums\StatusLunasBulanan;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use App\Modules\Periode\Support\BulanPenarikan;
use App\Modules\Rumah\Models\Rumah;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Posisi jimpitan bulanan per rumah, dihitung (view) dari pencatatan mingguan — data pencatatan
 * yang sudah ada tidak diubah dan tidak dimigrasikan.
 *
 * Aturan hitung (target T = pengaturan "jimpitan.target_bulanan" yang berlaku saat ini):
 * - Bulan sebuah pencatatan ditentukan dari bulan kalender HARI SABTU periode mingguannya
 *   (aturan Sabtu, keputusan Ilham 2026-12-10 — lihat Periode\Support\BulanPenarikan):
 *   penarikan Sabtu awal bulan masuk bulan itu, bukan bulan sebelumnya.
 * - total(bulan) = saldo_awal + terbayar(bulan); hanya pencatatan berstatus data "aktif" yang dihitung.
 * - Bila total >= T, rumah mencapai target dan kelebihan (total - T) menjadi saldo_awal bulan
 *   berikutnya. Bila belum mencapai target, tidak ada saldo yang terbawa (kekurangan bulan itu
 *   tetap tunggakan bulan itu, sama seperti laporan tunggakan mingguan).
 * - Rantai dihitung berurutan dari bulan pencatatan pertama rumah ybs, termasuk bulan-bulan
 *   tanpa pembayaran sama sekali (saldo tetap terbawa dan terkonsumsi satu target per bulan).
 * - Status: "lunas_terverifikasi" bila admin sudah mengesahkan bulan tsb (catatan verifikasi
 *   adalah fakta yang berdiri sendiri), selain itu "mencapai_target" / "belum_lunas" dari hitungan.
 */
final class PosisiBulanan
{
    public static function target(): int
    {
        return (int) DaftarPengaturan::ambil('jimpitan.target_bulanan');
    }

    /**
     * Total diterima aktif per rumah per bulan kalender ("Y-m" => nominal), dari seluruh riwayat.
     *
     * @param  array<int, string>|null  $rumahIds  null = semua rumah
     * @param  bool  $hanyaTerverifikasi  true = hanya pencatatan yang tugasnya sudah diverifikasi
     *                                    Admin/bendahara (dasar "Zona Saya" petugas, desain 2026-12-08:
     *                                    angka resmi yang boleh disampaikan ke warga).
     * @return array<string, array<string, int>>
     */
    public static function totalPerBulan(?array $rumahIds = null, bool $hanyaTerverifikasi = false): array
    {
        $baris = DB::table('pencatatan_jimpitan as p')
            ->join('periode_jimpitan as pr', 'pr.id', '=', 'p.periode_id')
            ->where('p.status_data', StatusData::Aktif->value)
            ->when($hanyaTerverifikasi, fn ($q) => $q
                ->join('tugas_petugas as tp', 'tp.id', '=', 'p.tugas_id')
                ->where('tp.status', StatusTugas::Diverifikasi->value))
            ->when($rumahIds !== null, fn ($q) => $q->whereIn('p.rumah_id', $rumahIds))
            ->groupBy('p.rumah_id', 'pr.tanggal_mulai')
            ->get(['p.rumah_id', 'pr.tanggal_mulai', DB::raw('sum(p.nominal_diterima) as total')]);

        $hasil = [];
        foreach ($baris as $b) {
            $kunci = BulanPenarikan::kunciDariTanggalMulai($b->tanggal_mulai);
            $hasil[$b->rumah_id][$kunci] = ($hasil[$b->rumah_id][$kunci] ?? 0) + (int) $b->total;
        }

        return $hasil;
    }

    /**
     * Lipat rantai saldo dari peta total per bulan menjadi posisi bulan yang diminta.
     *
     * @param  array<string, int>  $perBulan  "Y-m" => total diterima bulan itu
     * @return array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, mencapai_target: bool, saldo_akhir: int}
     */
    public static function lipat(array $perBulan, int $tahun, int $bulan, int $target): array
    {
        $diminta = sprintf('%04d-%02d', $tahun, $bulan);

        if ($perBulan === []) {
            return [
                'target' => $target, 'saldo_awal' => 0, 'terbayar_bulan_ini' => 0,
                'total' => 0, 'mencapai_target' => $target <= 0, 'saldo_akhir' => 0,
            ];
        }

        $kunciPertama = min(array_keys($perBulan));
        if ($diminta < $kunciPertama) {
            return [
                'target' => $target, 'saldo_awal' => 0, 'terbayar_bulan_ini' => 0,
                'total' => 0, 'mencapai_target' => $target <= 0, 'saldo_akhir' => 0,
            ];
        }

        $saldo = 0;
        $kursi = CarbonImmutable::createFromFormat('Y-m-d', $kunciPertama.'-01');
        $posisi = null;
        while ($kursi->format('Y-m') <= $diminta) {
            $kunci = $kursi->format('Y-m');
            $terbayar = $perBulan[$kunci] ?? 0;
            $total = $saldo + $terbayar;
            $mencapai = $total >= $target;
            $posisi = [
                'target' => $target,
                'saldo_awal' => $saldo,
                'terbayar_bulan_ini' => $terbayar,
                'total' => $total,
                'mencapai_target' => $mencapai,
                'saldo_akhir' => $mencapai ? $total - $target : 0,
            ];
            $saldo = $posisi['saldo_akhir'];
            $kursi = $kursi->addMonth();
        }

        return $posisi;
    }

    /**
     * Posisi satu rumah pada bulan tertentu.
     *
     * @return array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, mencapai_target: bool, saldo_akhir: int}
     */
    public static function hitung(Rumah $rumah, int $tahun, int $bulan, ?int $target = null, bool $hanyaTerverifikasi = false): array
    {
        $target ??= self::target();
        $perBulan = self::totalPerBulan([$rumah->id], $hanyaTerverifikasi)[$rumah->id] ?? [];

        return self::lipat($perBulan, $tahun, $bulan, $target);
    }

    /**
     * Posisi banyak rumah pada bulan yang sama (satu query agregat untuk semua rumah).
     *
     * @param  Collection<int, Rumah>  $daftarRumah
     * @return array<string, array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, mencapai_target: bool, saldo_akhir: int}>
     */
    public static function hitungBanyak(Collection $daftarRumah, int $tahun, int $bulan, ?int $target = null, bool $hanyaTerverifikasi = false): array
    {
        $target ??= self::target();
        $semua = self::totalPerBulan($daftarRumah->pluck('id')->all(), $hanyaTerverifikasi);

        $hasil = [];
        foreach ($daftarRumah as $rumah) {
            $hasil[$rumah->id] = self::lipat($semua[$rumah->id] ?? [], $tahun, $bulan, $target);
        }

        return $hasil;
    }

    /** Status tampil dari posisi hitungan + ada/tidaknya catatan verifikasi admin. */
    public static function status(array $posisi, bool $terverifikasi): StatusLunasBulanan
    {
        if ($terverifikasi) {
            return StatusLunasBulanan::LunasTerverifikasi;
        }

        return $posisi['mencapai_target'] ? StatusLunasBulanan::MencapaiTarget : StatusLunasBulanan::BelumLunas;
    }
}
