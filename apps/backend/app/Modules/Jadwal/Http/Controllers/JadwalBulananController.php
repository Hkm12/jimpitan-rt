<?php

namespace App\Modules\Jadwal\Http\Controllers;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Actions\GenerateJadwalBulananAction;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Support\KalenderBulanan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Wizard "Jadwalkan 1 Bulan" (Web Admin, desain 2026-12-10).
 *
 * GET  /jadwal/bulanan?bulan=YYYY-MM → data grid (Sabtu bulan itu, pool per zona,
 *      petugas yang sudah terjadwal, penanda terkunci, Sabtu terakhir sebelumnya).
 * POST /jadwal/bulanan → generate (lihat GenerateJadwalBulananAction).
 * Hanya bulan berjalan dan mendatang yang dilayani (keputusan Ilham untuk pertanyaan 3).
 */
class JadwalBulananController extends Controller
{
    public function grid(Request $request): JsonResponse
    {
        $data = $request->validate(['bulan' => ['required', 'date_format:Y-m']]);
        [$tahun, $bulanKe] = array_map('intval', explode('-', $data['bulan']));
        $hariIni = WaktuServer::hariIni();

        if ($data['bulan'] < $hariIni->format('Y-m')) {
            throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                ['bulan' => ['Wizard hanya melayani bulan berjalan dan bulan mendatang.']]);
        }

        $daftarZona = Zona::query()->orderBy('urutan')->orderBy('nama')->get();
        $pool = $this->poolPerZona($daftarZona);

        $sabtu = KalenderBulanan::sabtuDalamBulan($tahun, $bulanKe);
        $baris = array_map(fn (CarbonImmutable $s) => $this->barisSabtu($s, $hariIni), $sabtu);

        $sebelumnya = KalenderBulanan::sabtuTerakhirSebelum($tahun, $bulanKe);
        $barisSebelumnya = $sebelumnya === null ? null : $this->barisSabtu($sebelumnya, $hariIni);

        return ApiResponse::data([
            'bulan' => $data['bulan'],
            'zona' => $daftarZona->map(fn (Zona $z) => [
                'id' => $z->id,
                'nama' => $z->nama,
                'urutan' => $z->urutan,
                'ketua_petugas_id' => $z->ketua_petugas_id,
                'pool' => $pool[$z->id] ?? [],
            ])->values()->all(),
            'sabtu' => $baris,
            'sabtu_sebelumnya' => $barisSebelumnya,
        ]);
    }

    public function generate(Request $request, GenerateJadwalBulananAction $generate): JsonResponse
    {
        $data = $request->validate([
            'bulan' => ['required', 'date_format:Y-m'],
            'jam_mulai' => ['nullable', 'date_format:H:i'],
            'jam_selesai' => ['nullable', 'date_format:H:i'],
            'pilihan' => ['present', 'array'],
            'pilihan.*.tanggal' => ['required', 'date_format:Y-m-d'],
            'pilihan.*.zona_id' => ['required', 'uuid', Rule::exists('zona', 'id')],
            'pilihan.*.petugas_ids' => ['present', 'array'],
            'pilihan.*.petugas_ids.*' => ['uuid'],
        ]);

        $hasil = $generate($data['bulan'], $data['jam_mulai'] ?? null, $data['jam_selesai'] ?? null,
            $data['pilihan'], $request->user());

        return ApiResponse::data($hasil);
    }

    /**
     * Pool per zona: petugas AKTIF yang penempatan zona permanennya zona itu
     * (Kunci Zona Permanen). Ketua zona ditandai.
     *
     * @return array<string, array<int, array{id: string, kode_petugas: string, nama: ?string, ketua: bool}>>
     */
    private function poolPerZona($daftarZona): array
    {
        $petugas = Petugas::query()->with('user')
            ->whereIn('zona_id', $daftarZona->pluck('id'))
            ->get()
            ->filter(fn (Petugas $p) => ! $p->trashed() && $p->user !== null && $p->user->aktif);

        $hasil = [];
        foreach ($daftarZona as $zona) {
            $hasil[$zona->id] = $petugas
                ->where('zona_id', $zona->id)
                ->sortBy('kode_petugas')
                ->map(fn (Petugas $p) => [
                    'id' => $p->id,
                    'kode_petugas' => $p->kode_petugas,
                    'nama' => $p->user?->nama,
                    'ketua' => $zona->ketua_petugas_id === $p->id,
                ])->values()->all();
        }

        return $hasil;
    }

    /** Satu baris grid: Sabtu + periode penampungnya + petugas yang sudah terjadwal per zona. */
    private function barisSabtu(CarbonImmutable $sabtu, CarbonImmutable $hariIni): array
    {
        // Periode penampung dicari dari tanggal Senin minggunya (tanpa membuat baru).
        $senin = $sabtu->startOfWeek(CarbonImmutable::MONDAY);
        $periode = PeriodeJimpitan::query()
            ->whereDate('tanggal_mulai', $senin->toDateString())->first();

        $terjadwal = JadwalPetugas::query()->with('petugas.user')
            ->whereDate('tanggal_tugas', $sabtu->toDateString())
            ->where('status', StatusJadwal::Terjadwal->value)
            ->get()
            ->groupBy(fn (JadwalPetugas $j) => $j->zona_id ?? '')
            ->map(fn ($grup) => $grup->map(fn (JadwalPetugas $j) => [
                'petugas_id' => $j->petugas_id,
                'nama' => $j->petugas?->user?->nama,
                'kode_petugas' => $j->petugas?->kode_petugas,
            ])->values()->all())
            ->all();

        return [
            'tanggal' => $sabtu->toDateString(),
            'sudah_lewat' => $sabtu->toDateString() < $hariIni->toDateString(),
            'periode' => $periode === null ? null : [
                'id' => $periode->id,
                'kode' => $periode->kode,
                'status' => $periode->status->value,
            ],
            'terjadwal' => $terjadwal,
        ];
    }
}
