<?php

namespace App\Modules\Regu\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Jimpitan\Models\VerifikasiLunasBulanan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Periode\Support\BulanPenarikan;
use App\Modules\Regu\Support\ZonaSaya;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Rekap Bulanan (Kunci Zona Permanen, 2026-12-09): tabel posisi bulanan SEMUA zona,
 * hanya-baca untuk semua petugas (zona sendiri diurutkan pertama). Angka per rumah
 * memakai sumber yang sama persis dengan Zona Saya — PosisiBulanan dengan
 * hanyaTerverifikasi: true — dan sel mingguan hanya dari pencatatan aktif yang
 * tugasnya sudah diverifikasi. Endpoint Zona Saya lama tidak berubah dan tetap
 * membatasi petugas pada zonanya sendiri.
 */
class MobileRekapBulananController extends Controller
{
    /** @return array{tahun: int, bulan: int} */
    private function bulanDiminta(Request $request): array
    {
        $data = $request->validate([
            'tahun' => ['sometimes', 'integer', 'min:2000', 'max:2100'],
            'bulan' => ['sometimes', 'integer', 'min:1', 'max:12'],
        ]);

        $sekarang = WaktuServer::hariIni();

        return [
            'tahun' => (int) ($data['tahun'] ?? $sekarang->year),
            'bulan' => (int) ($data['bulan'] ?? $sekarang->month),
        ];
    }

    public function index(Request $request): JsonResponse
    {
        ['tahun' => $tahun, 'bulan' => $bulan] = $this->bulanDiminta($request);
        $target = PosisiBulanan::target();
        $petugas = $request->user()->petugas;
        $zonaSayaId = $petugas?->zona_id;

        // Minggu penarikan bulan ini: periode yang HARI SABTU-nya jatuh di bulan+tahun
        // diminta (atribusi bulan aturan Sabtu, sama seperti PosisiBulanan).
        $rentang = BulanPenarikan::rentangTanggalMulai($tahun, $bulan);
        $periode = PeriodeJimpitan::query()
            ->whereDate('tanggal_mulai', '>=', $rentang['mulai'])
            ->whereDate('tanggal_mulai', '<', $rentang['akhir'])
            ->orderBy('tanggal_mulai')
            ->get();
        $minggu = $periode->map(fn (PeriodeJimpitan $p, int $i) => [
            'periode_id' => $p->id,
            'label' => 'Mg '.($i + 1),
            'tanggal_mulai' => $p->tanggal_mulai->toDateString(),
            'tanggal_sabtu' => $p->tanggal_mulai->addDays(5)->toDateString(),
        ])->values()->all();

        // Zona petugas yang membuka tampil pertama, sisanya menurut urutan zona.
        $daftarZona = Zona::query()->orderBy('urutan')->orderBy('nama')->get()
            ->sortBy(fn (Zona $z) => $z->id === $zonaSayaId ? 0 : 1)
            ->values();

        $daftarRumah = Rumah::query()
            ->whereIn('zona_id', $daftarZona->pluck('id'))
            ->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
            ->orderBy('kode_rumah')
            ->get();
        $rumahPerZona = $daftarRumah->groupBy('zona_id');

        $posisi = PosisiBulanan::hitungBanyak($daftarRumah, $tahun, $bulan, $target, hanyaTerverifikasi: true);
        $verifikasi = VerifikasiLunasBulanan::query()
            ->where('tahun', $tahun)->where('bulan', $bulan)
            ->whereIn('rumah_id', $daftarRumah->pluck('id'))
            ->get()->keyBy('rumah_id');

        // Sel mingguan: satu query untuk semua rumah × semua periode bulan ini —
        // hanya pencatatan aktif pada tugas berstatus Diverifikasi.
        $sel = [];
        if ($periode->isNotEmpty() && $daftarRumah->isNotEmpty()) {
            PencatatanJimpitan::query()
                ->join('tugas_petugas as tp', 'tp.id', '=', 'pencatatan_jimpitan.tugas_id')
                ->whereIn('pencatatan_jimpitan.rumah_id', $daftarRumah->pluck('id'))
                ->whereIn('pencatatan_jimpitan.periode_id', $periode->pluck('id'))
                ->where('pencatatan_jimpitan.status_data', StatusData::Aktif->value)
                ->where('tp.status', StatusTugas::Diverifikasi->value)
                ->get(['pencatatan_jimpitan.rumah_id', 'pencatatan_jimpitan.periode_id', 'pencatatan_jimpitan.nominal_diterima'])
                ->each(function ($p) use (&$sel) {
                    $sel[$p->rumah_id][$p->periode_id] = (int) $p->nominal_diterima;
                });
        }

        $dataResmiGlobal = null;
        $zonaData = $daftarZona->map(function (Zona $zona) use ($rumahPerZona, $posisi, $verifikasi, $periode, $sel, &$dataResmiGlobal) {
            $rumahZona = $rumahPerZona->get($zona->id, collect());
            $dataResmi = ZonaSaya::dataResmiSampai($zona->id);
            if ($dataResmi !== null && ($dataResmiGlobal === null || $dataResmi > $dataResmiGlobal)) {
                $dataResmiGlobal = $dataResmi;
            }

            $jumlahLunas = 0;
            $baris = $rumahZona->map(function (Rumah $r) use ($posisi, $verifikasi, $periode, $sel, &$jumlahLunas) {
                $p = $posisi[$r->id];
                $status = PosisiBulanan::status($p, $verifikasi->has($r->id));
                if ($p['mencapai_target']) {
                    $jumlahLunas++;
                }

                return [
                    'rumah' => [
                        'id' => $r->id,
                        'kode_rumah' => $r->kode_rumah,
                        'alamat' => $r->alamat,
                        'nomor_rumah' => $r->nomor_rumah,
                        'nama_kepala_keluarga' => $r->nama_kepala_keluarga,
                    ],
                    'sel' => $periode->map(fn (PeriodeJimpitan $per) => [
                        'periode_id' => $per->id,
                        'nominal' => $sel[$r->id][$per->id] ?? null,
                    ])->values()->all(),
                    'target' => $p['target'],
                    'saldo_awal' => $p['saldo_awal'],
                    'terbayar_bulan_ini' => $p['terbayar_bulan_ini'],
                    'total' => $p['total'],
                    'kurang' => max(0, $p['target'] - $p['total']),
                    'lunas' => $p['mencapai_target'],
                    'status' => $status->value,
                    'tunggakan' => $p['tunggakan'],
                    'keterangan' => $p['keterangan'],
                ];
            });

            return [
                'zona' => ['id' => $zona->id, 'nama' => $zona->nama, 'urutan' => $zona->urutan],
                'data_resmi_sampai' => $dataResmi,
                'ringkasan' => ['total_rumah' => $rumahZona->count(), 'jumlah_lunas' => $jumlahLunas],
                'rumah' => $baris->values()->all(),
            ];
        });

        return ApiResponse::data([
            'tahun' => $tahun,
            'bulan' => $bulan,
            'target' => $target,
            'data_resmi_sampai' => $dataResmiGlobal,
            'zona_saya_id' => $zonaSayaId,
            'minggu' => $minggu,
            'zona' => $zonaData->values()->all(),
        ]);
    }

    /**
     * Rincian satu rumah — bentuk yang sama dengan rincian Zona Saya (baris + riwayat
     * mingguan terverifikasi), tetapi TANPA penolakan lintas zona: semua zona hanya-lihat.
     */
    public function show(Request $request, Rumah $rumah): JsonResponse
    {
        ['tahun' => $tahun, 'bulan' => $bulan] = $this->bulanDiminta($request);

        $target = PosisiBulanan::target();
        $p = PosisiBulanan::hitung($rumah, $tahun, $bulan, $target, hanyaTerverifikasi: true);
        $terverifikasi = VerifikasiLunasBulanan::query()
            ->where('rumah_id', $rumah->id)->where('tahun', $tahun)->where('bulan', $bulan)
            ->exists();
        $status = PosisiBulanan::status($p, $terverifikasi);

        return ApiResponse::data([
            ...$this->bentukBaris($rumah, $p, $status->value),
            'tahun' => $tahun,
            'bulan' => $bulan,
            'data_resmi_sampai' => $rumah->zona_id === null ? null : ZonaSaya::dataResmiSampai($rumah->zona_id),
            'riwayat' => ZonaSaya::riwayatBulanan($rumah, $tahun, $bulan),
        ]);
    }

    /** Sama persis dengan MobileZonaSayaController::bentukBaris. @param array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, mencapai_target: bool, saldo_akhir: int} $p */
    private function bentukBaris(Rumah $rumah, array $p, string $status): array
    {
        return [
            'rumah' => [
                'id' => $rumah->id,
                'kode_rumah' => $rumah->kode_rumah,
                'alamat' => $rumah->alamat,
                'nomor_rumah' => $rumah->nomor_rumah,
                'nama_kepala_keluarga' => $rumah->nama_kepala_keluarga,
            ],
            'target' => $p['target'],
            'saldo_awal' => $p['saldo_awal'],
            'terbayar_bulan_ini' => $p['terbayar_bulan_ini'],
            'total' => $p['total'],
            'kurang' => max(0, $p['target'] - $p['total']),
            'lunas' => $p['mencapai_target'],
            'status' => $status,
            'saldo_bulan_depan' => $p['saldo_akhir'],
            'tunggakan' => $p['tunggakan'],
            'keterangan' => $p['keterangan'],
        ];
    }
}
