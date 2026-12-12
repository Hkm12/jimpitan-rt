<?php

namespace App\Modules\Jimpitan\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jimpitan\Actions\PemutihanTunggakanAction;
use App\Modules\Jimpitan\Actions\VerifikasiLunasBulananAction;
use App\Modules\Jimpitan\Models\VerifikasiLunasBulanan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * WA-09b: Rekap lunas jimpitan bulanan per rumah + pengesahan admin.
 *
 * Posisi bulanan adalah hitungan dari pencatatan mingguan (lihat PosisiBulanan):
 * target flat per bulan; bagian rutin Rp2.000 masuk bulan berjalan, kelebihan
 * menutup tunggakan tertua dulu lalu bulan berjalan, sisanya kredit berikutnya.
 * Admin/bendahara dapat memutihkan kekurangan satu bulan (tercatat + audit).
 */
class LunasBulananController extends Controller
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

        $daftarRumah = Rumah::query()->with('zona')
            ->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
            ->orderBy('kode_rumah')->get();

        $posisi = PosisiBulanan::hitungBanyak($daftarRumah, $tahun, $bulan, $target);
        $verifikasi = VerifikasiLunasBulanan::query()->with('admin')
            ->where('tahun', $tahun)->where('bulan', $bulan)
            ->whereIn('rumah_id', $daftarRumah->pluck('id'))
            ->get()->keyBy('rumah_id');

        $ringkasan = [
            'total_rumah' => $daftarRumah->count(),
            'lunas_terverifikasi' => 0,
            'mencapai_target' => 0,
            'belum_lunas' => 0,
            'total_terbayar' => 0,
            'total_saldo_bulan_depan' => 0,
        ];

        $rumah = $daftarRumah->map(function (Rumah $r) use ($posisi, $verifikasi, &$ringkasan) {
            $p = $posisi[$r->id];
            $v = $verifikasi->get($r->id);
            $status = PosisiBulanan::status($p, $v !== null);

            $ringkasan[match ($status->value) {
                'lunas_terverifikasi' => 'lunas_terverifikasi',
                'mencapai_target' => 'mencapai_target',
                default => 'belum_lunas',
            }]++;
            $ringkasan['total_terbayar'] += $p['terbayar_bulan_ini'];
            $ringkasan['total_saldo_bulan_depan'] += $p['saldo_akhir'];

            return $this->bentukBaris($r, $p, $status->value, $v);
        });

        return ApiResponse::data([
            'tahun' => $tahun,
            'bulan' => $bulan,
            'target' => $target,
            'ringkasan' => $ringkasan,
            'rumah' => $rumah->values()->all(),
        ]);
    }

    public function verifikasi(Request $request, Rumah $rumah, VerifikasiLunasBulananAction $aksi): JsonResponse
    {
        $data = $request->validate([
            'tahun' => ['sometimes', 'integer', 'min:2000', 'max:2100'],
            'bulan' => ['sometimes', 'integer', 'min:1', 'max:12'],
            'catatan' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $sekarang = WaktuServer::hariIni();
        $tahun = (int) ($data['tahun'] ?? $sekarang->year);
        $bulan = (int) ($data['bulan'] ?? $sekarang->month);

        $verifikasi = $aksi($rumah, $tahun, $bulan, $data['catatan'] ?? null, $request->user());
        $verifikasi->load('admin');
        $rumah->load('zona');

        $posisi = PosisiBulanan::hitung($rumah, $tahun, $bulan);
        $status = PosisiBulanan::status($posisi, true);

        return ApiResponse::data($this->bentukBaris($rumah, $posisi, $status->value, $verifikasi));
    }

    public function pemutihan(Request $request, Rumah $rumah, PemutihanTunggakanAction $aksi): JsonResponse
    {
        $data = $request->validate([
            'tahun' => ['required', 'integer', 'min:2000', 'max:2100'],
            'bulan' => ['required', 'integer', 'min:1', 'max:12'],
            'nominal' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'alasan' => ['required', 'string', 'max:500'],
        ]);

        $tahun = (int) $data['tahun'];
        $bulan = (int) $data['bulan'];
        $pemutihan = $aksi($rumah, $tahun, $bulan, $data['nominal'] ?? null, $data['alasan'], $request->user());
        $pemutihan->load('admin');
        $rumah->load('zona');

        $posisi = PosisiBulanan::hitung($rumah, $tahun, $bulan);
        $verifikasi = VerifikasiLunasBulanan::query()->with('admin')
            ->where('rumah_id', $rumah->id)->where('tahun', $tahun)->where('bulan', $bulan)
            ->first();
        $status = PosisiBulanan::status($posisi, $verifikasi !== null);

        return ApiResponse::data([
            ...$this->bentukBaris($rumah, $posisi, $status->value, $verifikasi),
            'tahun' => $tahun,
            'bulan' => $bulan,
            'pemutihan' => [
                'id' => $pemutihan->id,
                'nominal' => $pemutihan->nominal,
                'alasan' => $pemutihan->alasan,
                'admin' => $pemutihan->admin === null ? null : ['id' => $pemutihan->admin->id, 'nama' => $pemutihan->admin->nama],
                'pada' => WaktuServer::iso($pemutihan->created_at),
            ],
        ]);
    }

    /** @param array{target: int, saldo_awal: int, terbayar_bulan_ini: int, total: int, saldo_akhir: int, tunggakan: array<int, mixed>, keterangan: array<int, string>} $p */
    private function bentukBaris(Rumah $rumah, array $p, string $status, ?VerifikasiLunasBulanan $v): array
    {
        return [
            'rumah' => [
                'id' => $rumah->id,
                'kode_rumah' => $rumah->kode_rumah,
                'alamat' => $rumah->alamat,
                'nomor_rumah' => $rumah->nomor_rumah,
                'nama_kepala_keluarga' => $rumah->nama_kepala_keluarga,
                'zona' => $rumah->zona === null ? null : ['id' => $rumah->zona->id, 'nama' => $rumah->zona->nama],
            ],
            'target' => $p['target'],
            'saldo_awal' => $p['saldo_awal'],
            'terbayar_bulan_ini' => $p['terbayar_bulan_ini'],
            'total' => $p['total'],
            'status' => $status,
            'saldo_bulan_depan' => $p['saldo_akhir'],
            'tunggakan' => $p['tunggakan'],
            'keterangan' => $p['keterangan'],
            'verifikasi' => $v === null ? null : [
                'admin' => $v->admin === null ? null : ['id' => $v->admin->id, 'nama' => $v->admin->nama],
                'pada' => WaktuServer::iso($v->created_at),
                'catatan' => $v->catatan,
            ],
        ];
    }
}
