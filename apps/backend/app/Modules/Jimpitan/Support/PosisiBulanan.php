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
 * Posisi jimpitan bulanan per rumah, dihitung (view) dari pencatatan mingguan +
 * pemutihan tunggakan — data pencatatan yang sudah ada tidak diubah/dimigrasikan.
 *
 * Aturan alokasi (keputusan Ilham 2026-12-12, target T = pengaturan
 * "jimpitan.target_bulanan", rutin mingguan Rp2.000):
 * - Bulan sebuah pencatatan ditentukan dari bulan kalender HARI SABTU periode
 *   mingguannya (aturan Sabtu — lihat Periode\Support\BulanPenarikan).
 * - Pembayaran diproses satu per satu secara kronologis. Bagian rutin =
 *   min(nominal, 2000, sisa target bulan pembayaran) masuk bulan berjalan.
 *   Kelebihan di atas rutin: menutup tunggakan bulan-bulan sebelumnya (tertua
 *   dulu), sisa kelebihan masuk bulan berjalan sampai target, sisa berikutnya
 *   menjadi kredit bulan-bulan berikutnya (berantai).
 * - Jadi pembayaran rutin Rp2.000 tidak pernah menggeser tunggakan lama;
 *   tunggakan hanya tertutup oleh kelebihan di atas rutin (atau pemutihan).
 * - Pemutihan (tabel pemutihan_tunggakan) mengisi bulan yang diputihkan pada
 *   akhir bulan tsb, sebatas kekurangan bulan itu; bukan uang tunai sehingga
 *   tidak masuk terbayar_bulan_ini dan kelebihannya tidak menjadi kredit.
 * - Rantai dihitung berurutan dari bulan pembayaran/pemutihan pertama rumah
 *   ybs; bulan tanpa pembayaran di tengah rantai menjadi tunggakan penuh
 *   kecuali tertutup kredit/pemutihan.
 * - total = jumlah teralokasi ke bulan diminta (termasuk kredit masuk dan
 *   pemutihan), dibatasi target. saldo_awal = kredit yang masuk bulan diminta,
 *   saldo_akhir = kredit yang keluar ke bulan berikutnya.
 * - tunggakan = sisa kekurangan bulan-bulan SEBELUM bulan diminta setelah
 *   alokasi s.d. akhir bulan diminta; keterangan = kalimat sederhana untuk
 *   petugas/warga (tanpa istilah alokasi).
 * - Status: "lunas_terverifikasi" bila admin sudah mengesahkan bulan tsb,
 *   selain itu "mencapai_target" / "belum_lunas" dari hitungan.
 */
final class PosisiBulanan
{
    /** Nominal rutin mingguan (keputusan Ilham 2026-12-12). */
    public const NOMINAL_RUTIN = 2000;

    /** @var array<int, string> */
    private const NAMA_BULAN = [
        1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
        5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
        9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
    ];

    public static function target(): int
    {
        return (int) DaftarPengaturan::ambil('jimpitan.target_bulanan');
    }

    /**
     * Pembayaran aktif per rumah, urut kronologis (periode, lalu waktu catat).
     *
     * @param  array<int, string>|null  $rumahIds  null = semua rumah
     * @param  bool  $hanyaTerverifikasi  true = hanya pencatatan yang tugasnya sudah
     *                                    diverifikasi Admin/bendahara (dasar Zona Saya &
     *                                    Rekap Bulanan petugas: angka resmi untuk warga).
     * @return array<string, array<int, array{bulan: string, nominal: int}>>
     */
    public static function pembayaranPerRumah(?array $rumahIds = null, bool $hanyaTerverifikasi = false): array
    {
        $baris = DB::table('pencatatan_jimpitan as p')
            ->join('periode_jimpitan as pr', 'pr.id', '=', 'p.periode_id')
            ->where('p.status_data', StatusData::Aktif->value)
            ->when($hanyaTerverifikasi, fn ($q) => $q
                ->join('tugas_petugas as tp', 'tp.id', '=', 'p.tugas_id')
                ->where('tp.status', StatusTugas::Diverifikasi->value))
            ->when($rumahIds !== null, fn ($q) => $q->whereIn('p.rumah_id', $rumahIds))
            ->orderBy('pr.tanggal_mulai')
            ->orderBy('p.dicatat_at_perangkat')
            ->orderBy('p.created_at')
            ->orderBy('p.id')
            ->get(['p.rumah_id', 'pr.tanggal_mulai', 'p.nominal_diterima']);

        $hasil = [];
        foreach ($baris as $b) {
            $hasil[$b->rumah_id][] = [
                'bulan' => BulanPenarikan::kunciDariTanggalMulai($b->tanggal_mulai),
                'nominal' => (int) $b->nominal_diterima,
            ];
        }

        return $hasil;
    }

    /**
     * Total diterima aktif per rumah per bulan kalender ("Y-m" => nominal).
     * Dipertahankan untuk pemakai lama; alokasi memakai pembayaran individual.
     *
     * @param  array<int, string>|null  $rumahIds
     * @return array<string, array<string, int>>
     */
    public static function totalPerBulan(?array $rumahIds = null, bool $hanyaTerverifikasi = false): array
    {
        $hasil = [];
        foreach (self::pembayaranPerRumah($rumahIds, $hanyaTerverifikasi) as $rumahId => $daftar) {
            foreach ($daftar as $bayar) {
                $hasil[$rumahId][$bayar['bulan']] = ($hasil[$rumahId][$bayar['bulan']] ?? 0) + $bayar['nominal'];
            }
        }

        return $hasil;
    }

    /**
     * Total pemutihan per rumah per bulan ("Y-m" => nominal). Pemutihan adalah
     * keputusan admin/bendahara, jadi selalu masuk hitungan (termasuk mode
     * hanyaTerverifikasi).
     *
     * @param  array<int, string>|null  $rumahIds
     * @return array<string, array<string, int>>
     */
    public static function pemutihanPerRumah(?array $rumahIds = null): array
    {
        $baris = DB::table('pemutihan_tunggakan')
            ->when($rumahIds !== null, fn ($q) => $q->whereIn('rumah_id', $rumahIds))
            ->orderBy('tahun')->orderBy('bulan')->orderBy('created_at')->orderBy('id')
            ->get(['rumah_id', 'tahun', 'bulan', 'nominal']);

        $hasil = [];
        foreach ($baris as $b) {
            $kunci = sprintf('%04d-%02d', (int) $b->tahun, (int) $b->bulan);
            $hasil[$b->rumah_id][$kunci] = ($hasil[$b->rumah_id][$kunci] ?? 0) + (int) $b->nominal;
        }

        return $hasil;
    }

    /**
     * Lipat alokasi per pembayaran menjadi posisi bulan yang diminta.
     *
     * @param  array<int, array{bulan: string, nominal: int}>  $pembayaran  urut kronologis
     * @param  array<string, int>  $pemutihan  "Y-m" => total nominal pemutihan bulan itu
     * @return array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, mencapai_target: bool, saldo_akhir: int, tunggakan: array<int, array{tahun: int, bulan: int, nominal: int}>, keterangan: array<int, string>}
     */
    public static function lipat(array $pembayaran, array $pemutihan, int $tahun, int $bulan, int $target): array
    {
        $diminta = sprintf('%04d-%02d', $tahun, $bulan);
        $kosong = [
            'target' => $target, 'saldo_awal' => 0, 'terbayar_bulan_ini' => 0,
            'total' => 0, 'mencapai_target' => $target <= 0, 'saldo_akhir' => 0,
            'tunggakan' => [], 'keterangan' => [],
        ];

        $awalRantai = self::awalRantai($pembayaran, $pemutihan);
        if ($awalRantai === null || $diminta < $awalRantai) {
            return $kosong;
        }

        $hasil = self::simulasi($pembayaran, $pemutihan, $awalRantai, $diminta, $target);

        return $hasil['posisi'][$diminta] ?? $kosong;
    }

    /**
     * Kekurangan satu bulan setelah alokasi SELURUH riwayat yang ada (termasuk
     * pembayaran bulan-bulan sesudahnya yang kelebihannya menutup tunggakan
     * bulan tsb) — dasar validasi pemutihan agar tidak memutihkan bulan yang
     * sebenarnya sudah tertutup pembayaran berikutnya.
     */
    public static function kekurangan(Rumah $rumah, int $tahun, int $bulan, ?int $target = null): int
    {
        $target ??= self::target();
        $pembayaran = self::pembayaranPerRumah([$rumah->id])[$rumah->id] ?? [];
        $pemutihan = self::pemutihanPerRumah([$rumah->id])[$rumah->id] ?? [];

        $bulanTarget = sprintf('%04d-%02d', $tahun, $bulan);
        $awalRantai = self::awalRantai($pembayaran, $pemutihan);
        // Pemutihan dapat memulai rantai: bulan target sebelum riwayat pertama
        // kekurangan penuh sebesar target.
        $awal = $awalRantai === null || $bulanTarget < $awalRantai ? $bulanTarget : $awalRantai;

        $akhir = $bulanTarget;
        foreach ($pembayaran as $bayar) {
            $akhir = max($akhir, $bayar['bulan']);
        }
        foreach (array_keys($pemutihan) as $kunci) {
            $akhir = max($akhir, $kunci);
        }

        $hasil = self::simulasi($pembayaran, $pemutihan, $awal, $akhir, $target);

        return max(0, $target - ($hasil['terisi'][$bulanTarget] ?? 0));
    }

    /**
     * Posisi satu rumah pada bulan tertentu.
     *
     * @return array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, mencapai_target: bool, saldo_akhir: int, tunggakan: array<int, array{tahun: int, bulan: int, nominal: int}>, keterangan: array<int, string>}
     */
    public static function hitung(Rumah $rumah, int $tahun, int $bulan, ?int $target = null, bool $hanyaTerverifikasi = false): array
    {
        $target ??= self::target();
        $pembayaran = self::pembayaranPerRumah([$rumah->id], $hanyaTerverifikasi)[$rumah->id] ?? [];
        $pemutihan = self::pemutihanPerRumah([$rumah->id])[$rumah->id] ?? [];

        return self::lipat($pembayaran, $pemutihan, $tahun, $bulan, $target);
    }

    /**
     * Posisi banyak rumah pada bulan yang sama (dua query untuk semua rumah).
     *
     * @param  Collection<int, Rumah>  $daftarRumah
     * @return array<string, array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, mencapai_target: bool, saldo_akhir: int, tunggakan: array<int, array{tahun: int, bulan: int, nominal: int}>, keterangan: array<int, string>}>
     */
    public static function hitungBanyak(Collection $daftarRumah, int $tahun, int $bulan, ?int $target = null, bool $hanyaTerverifikasi = false): array
    {
        $target ??= self::target();
        $ids = $daftarRumah->pluck('id')->all();
        $semuaBayar = self::pembayaranPerRumah($ids, $hanyaTerverifikasi);
        $semuaPemutihan = self::pemutihanPerRumah($ids);

        $hasil = [];
        foreach ($daftarRumah as $rumah) {
            $hasil[$rumah->id] = self::lipat(
                $semuaBayar[$rumah->id] ?? [],
                $semuaPemutihan[$rumah->id] ?? [],
                $tahun,
                $bulan,
                $target,
            );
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

    /**
     * Bulan pertama rantai: pembayaran atau pemutihan paling awal.
     *
     * @param  array<int, array{bulan: string, nominal: int}>  $pembayaran
     * @param  array<string, int>  $pemutihan
     */
    private static function awalRantai(array $pembayaran, array $pemutihan): ?string
    {
        $kandidat = array_keys($pemutihan);
        foreach ($pembayaran as $bayar) {
            $kandidat[] = $bayar['bulan'];
        }

        return $kandidat === [] ? null : min($kandidat);
    }

    /**
     * Simulasi alokasi bulan demi bulan dari $awal s.d. $akhir (inklusif).
     *
     * @param  array<int, array{bulan: string, nominal: int}>  $pembayaran  urut kronologis
     * @param  array<string, int>  $pemutihan  "Y-m" => nominal
     * @return array{terisi: array<string, int>, posisi: array<string, array<string, mixed>>}
     */
    private static function simulasi(array $pembayaran, array $pemutihan, string $awal, string $akhir, int $target): array
    {
        $perBulan = [];
        foreach ($pembayaran as $bayar) {
            $perBulan[$bayar['bulan']][] = $bayar['nominal'];
        }

        $terisi = [];            // "Y-m" => teralokasi ke bulan itu (maks target)
        $pemutihanEfektif = [];  // "Y-m" => bagian pemutihan yang benar-benar mengisi
        $posisi = [];
        $kredit = 0;

        $kursi = CarbonImmutable::createFromFormat('Y-m-d', $awal.'-01');
        while (($kunci = $kursi->format('Y-m')) <= $akhir) {
            $terisi[$kunci] = 0;
            $saldoAwal = $kredit;

            // Kredit dari bulan-bulan sebelumnya mengisi bulan ini lebih dulu.
            $dariKredit = min($kredit, max(0, $target));
            $terisi[$kunci] += $dariKredit;
            $kredit -= $dariKredit;

            // Tunggakan pada awal bulan ini (sebelum pembayaran bulan ini),
            // untuk keterangan "dilunasi dari pembayaran bulan ini".
            $tunggakanAwal = [];
            foreach ($terisi as $bulanLalu => $isi) {
                if ($bulanLalu < $kunci && $isi < $target) {
                    $tunggakanAwal[$bulanLalu] = $target - $isi;
                }
            }

            $terbayarFisik = 0;
            $kreditDariBulanIni = 0;
            foreach ($perBulan[$kunci] ?? [] as $nominal) {
                $terbayarFisik += $nominal;

                // 1) Bagian rutin masuk bulan berjalan.
                $rutin = min($nominal, self::NOMINAL_RUTIN, max(0, $target - $terisi[$kunci]));
                $terisi[$kunci] += $rutin;
                $sisa = $nominal - $rutin;

                // 2) Kelebihan menutup tunggakan bulan sebelumnya, tertua dulu.
                if ($sisa > 0) {
                    foreach (array_keys($terisi) as $bulanLalu) {
                        if ($sisa <= 0) {
                            break;
                        }
                        if ($bulanLalu >= $kunci || $terisi[$bulanLalu] >= $target) {
                            continue;
                        }
                        $tutup = min($sisa, $target - $terisi[$bulanLalu]);
                        $terisi[$bulanLalu] += $tutup;
                        $sisa -= $tutup;
                    }
                }

                // 3) Sisa kelebihan masuk bulan berjalan sampai target.
                if ($sisa > 0) {
                    $tambah = min($sisa, max(0, $target - $terisi[$kunci]));
                    $terisi[$kunci] += $tambah;
                    $sisa -= $tambah;
                }

                // 4) Sisanya kredit bulan-bulan berikutnya.
                if ($sisa > 0) {
                    $kredit += $sisa;
                    $kreditDariBulanIni += $sisa;
                }
            }

            // Pemutihan mengisi bulan ini pada akhir bulan, sebatas kekurangan;
            // kelebihannya (bila pembayaran menyusul) tidak menjadi kredit.
            $pemutihanEfektif[$kunci] = min($pemutihan[$kunci] ?? 0, max(0, $target - $terisi[$kunci]));
            $terisi[$kunci] += $pemutihanEfektif[$kunci];

            $tunggakan = [];
            foreach ($terisi as $bulanLalu => $isi) {
                if ($bulanLalu < $kunci && $isi < $target) {
                    $tunggakan[] = [
                        'tahun' => (int) substr($bulanLalu, 0, 4),
                        'bulan' => (int) substr($bulanLalu, 5, 2),
                        'nominal' => $target - $isi,
                    ];
                }
            }

            $posisi[$kunci] = [
                'target' => $target,
                'saldo_awal' => $saldoAwal,
                'terbayar_bulan_ini' => $terbayarFisik,
                'total' => $terisi[$kunci],
                'mencapai_target' => $terisi[$kunci] >= $target,
                'saldo_akhir' => $kredit,
                'tunggakan' => $tunggakan,
                'keterangan' => self::keterangan(
                    $kursi,
                    $tunggakanAwal,
                    $terisi,
                    $tunggakan,
                    $pemutihanEfektif,
                    $kreditDariBulanIni > 0 && $kredit > 0,
                    $target,
                ),
            ];

            $kursi = $kursi->addMonth();
        }

        return ['terisi' => $terisi, 'posisi' => $posisi];
    }

    /**
     * Kalimat keterangan sederhana untuk bulan diminta.
     *
     * @param  array<string, int>  $tunggakanAwal  "Y-m" => kekurangan pada awal bulan diminta
     * @param  array<string, int>  $terisi
     * @param  array<int, array{tahun: int, bulan: int, nominal: int}>  $tunggakan
     * @param  array<string, int>  $pemutihanEfektif
     * @return array<int, string>
     */
    private static function keterangan(
        CarbonImmutable $bulanDiminta,
        array $tunggakanAwal,
        array $terisi,
        array $tunggakan,
        array $pemutihanEfektif,
        bool $adaKreditDariBulanIni,
        int $target,
    ): array {
        $keterangan = [];
        $namaDiminta = self::NAMA_BULAN[(int) $bulanDiminta->format('n')];

        foreach ($tunggakanAwal as $bulanLalu => $kurangAwal) {
            if (($terisi[$bulanLalu] ?? 0) >= $target) {
                $keterangan[] = 'Tunggakan '.self::namaBulan($bulanLalu, $bulanDiminta->year)
                    .' sudah dilunasi dari pembayaran '.$namaDiminta.'.';
            }
        }

        foreach ($tunggakan as $t) {
            $kunci = sprintf('%04d-%02d', $t['tahun'], $t['bulan']);
            $keterangan[] = 'Masih ada tunggakan '.self::namaBulan($kunci, $bulanDiminta->year)
                .': Rp'.number_format($t['nominal'], 0, ',', '.').'.';
        }

        $diminta = $bulanDiminta->format('Y-m');
        $adaPemutihan = ($pemutihanEfektif[$diminta] ?? 0) > 0;
        if (! $adaPemutihan) {
            foreach ($tunggakan as $t) {
                $kunci = sprintf('%04d-%02d', $t['tahun'], $t['bulan']);
                if (($pemutihanEfektif[$kunci] ?? 0) > 0) {
                    $adaPemutihan = true;
                    break;
                }
            }
        }
        if ($adaPemutihan) {
            $keterangan[] = 'Diputihkan bendahara.';
        }

        if ($adaKreditDariBulanIni) {
            $berikut = $bulanDiminta->addMonth();
            $keterangan[] = 'Kelebihan '.$namaDiminta.' masuk kredit '
                .self::NAMA_BULAN[(int) $berikut->format('n')].'.';
        }

        return $keterangan;
    }

    /** Nama bulan Indonesia; tahun disertakan bila berbeda dari tahun bulan diminta. */
    private static function namaBulan(string $kunci, int $tahunDiminta): string
    {
        $tahun = (int) substr($kunci, 0, 4);
        $nama = self::NAMA_BULAN[(int) substr($kunci, 5, 2)];

        return $tahun === $tahunDiminta ? $nama : $nama.' '.$tahun;
    }
}
