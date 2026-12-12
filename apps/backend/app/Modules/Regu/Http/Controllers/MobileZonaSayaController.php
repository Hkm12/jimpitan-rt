<?php

namespace App\Modules\Regu\Http\Controllers;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jimpitan\Models\VerifikasiLunasBulanan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Regu\Support\ZonaSaya;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Zona Saya (desain 2026-12-08): posisi jimpitan bulanan SEMUA rumah di zona regu petugas
 * sendiri — hanya-baca, diambil saat dibuka (bukan realtime). Angka yang tampil adalah
 * angka RESMI: hanya dari pencatatan yang tugasnya sudah diverifikasi Admin/bendahara
 * (lihat ZonaSaya & PosisiBulanan::$hanyaTerverifikasi). Zona lain tidak dapat diakses:
 * daftar selalu dibatasi zona petugas, dan rincian rumah di luar zona menjawab 404.
 */
class MobileZonaSayaController extends Controller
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
        $zona = $petugas === null ? null : ZonaSaya::zonaPetugas($petugas);

        if ($zona === null) {
            return ApiResponse::data([
                'zona' => null,
                'tahun' => $tahun,
                'bulan' => $bulan,
                'target' => $target,
                'data_resmi_sampai' => null,
                'ringkasan' => ['total_rumah' => 0, 'jumlah_lunas' => 0, 'total_terkumpul' => 0],
                'rumah' => [],
            ]);
        }

        $daftarRumah = Rumah::query()
            ->where('zona_id', $zona->id)
            ->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
            ->orderBy('kode_rumah')
            ->get();

        $posisi = PosisiBulanan::hitungBanyak($daftarRumah, $tahun, $bulan, $target, hanyaTerverifikasi: true);
        $verifikasi = VerifikasiLunasBulanan::query()
            ->where('tahun', $tahun)->where('bulan', $bulan)
            ->whereIn('rumah_id', $daftarRumah->pluck('id'))
            ->get()->keyBy('rumah_id');

        $ringkasan = ['total_rumah' => $daftarRumah->count(), 'jumlah_lunas' => 0, 'total_terkumpul' => 0];
        $rumah = $daftarRumah->map(function (Rumah $r) use ($posisi, $verifikasi, &$ringkasan) {
            $p = $posisi[$r->id];
            $status = PosisiBulanan::status($p, $verifikasi->has($r->id));
            if ($p['mencapai_target']) {
                $ringkasan['jumlah_lunas']++;
            }
            $ringkasan['total_terkumpul'] += $p['terbayar_bulan_ini'];

            return $this->bentukBaris($r, $p, $status->value);
        });

        return ApiResponse::data([
            'zona' => ['id' => $zona->id, 'nama' => $zona->nama],
            'tahun' => $tahun,
            'bulan' => $bulan,
            'target' => $target,
            'data_resmi_sampai' => ZonaSaya::dataResmiSampai($zona->id),
            'ringkasan' => $ringkasan,
            'rumah' => $rumah->values()->all(),
        ]);
    }

    public function show(Request $request, Rumah $rumah): JsonResponse
    {
        ['tahun' => $tahun, 'bulan' => $bulan] = $this->bulanDiminta($request);
        $petugas = $request->user()->petugas;
        $zona = $petugas === null ? null : ZonaSaya::zonaPetugas($petugas);

        // Penegakan zona di server: rumah di luar zona petugas = tidak ditemukan.
        if ($zona === null || $rumah->zona_id !== $zona->id) {
            throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404);
        }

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
            'data_resmi_sampai' => ZonaSaya::dataResmiSampai($zona->id),
            'riwayat' => ZonaSaya::riwayatBulanan($rumah, $tahun, $bulan),
        ]);
    }

    /** @param array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, mencapai_target: bool, saldo_akhir: int} $p */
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
