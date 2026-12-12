<?php

namespace App\Modules\Regu\Http\Controllers;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Regu\Support\PenentuRegu;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Pantauan ketua zona (Kunci Zona Permanen, 2026-12-09): ketua zona dapat MEMBACA
 * Rekap Regu live zonanya sendiri — termasuk malam ia tidak terjadwal — tanpa tombol
 * aksi apa pun. Tidak ada metode tulis yang dibuka di sini; otorisasi tunggalnya:
 * pemanggil tercatat sebagai zona.ketua_petugas_id. Selain itu 404.
 */
class MobilePantauanReguController extends Controller
{
    /** Zona yang dipimpin pemanggil; 404 bila pemanggil bukan ketua zona mana pun. */
    private function zonaDipimpin(Request $request): Zona
    {
        $petugas = $request->user()->petugas;
        $zona = $petugas === null ? null : Zona::query()->where('ketua_petugas_id', $petugas->id)->first();

        if ($zona === null) {
            throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404);
        }

        return $zona;
    }

    public function index(Request $request): JsonResponse
    {
        $zona = $this->zonaDipimpin($request);

        $malam = JadwalPetugas::query()
            ->join('periode_jimpitan as pr', 'pr.id', '=', 'jadwal_petugas.periode_id')
            ->where('jadwal_petugas.zona_id', $zona->id)
            ->whereNotNull('jadwal_petugas.tanggal_tugas')
            ->select(['jadwal_petugas.periode_id', 'pr.kode as periode_kode', 'jadwal_petugas.tanggal_tugas'])
            ->distinct()
            ->orderByDesc('jadwal_petugas.tanggal_tugas')
            ->limit(60)
            ->get()
            ->map(fn ($j) => [
                'periode_id' => $j->periode_id,
                'periode_kode' => $j->periode_kode,
                'tanggal' => CarbonImmutable::parse($j->tanggal_tugas)->toDateString(),
            ])
            ->values()
            ->all();

        return ApiResponse::data([
            'zona' => ['id' => $zona->id, 'nama' => $zona->nama],
            'malam' => $malam,
        ]);
    }

    public function detail(Request $request): JsonResponse
    {
        $zona = $this->zonaDipimpin($request);

        $data = $request->validate([
            'periode_id' => ['required', 'uuid'],
            'tanggal' => ['required', 'date'],
        ]);

        $periode = PeriodeJimpitan::query()->find($data['periode_id']);
        if ($periode === null) {
            throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404);
        }

        $tanggal = CarbonImmutable::parse($data['tanggal'])->toDateString();

        // Malam yang dapat dipantau hanya malam yang ada jadwalnya di zona yang dipimpin
        // (daftar yang sama dengan index) — malam zona lain menjawab 404.
        $adaJadwalZona = JadwalPetugas::query()
            ->where('periode_id', $periode->id)
            ->where('zona_id', $zona->id)
            ->whereDate('tanggal_tugas', $tanggal)
            ->exists();
        if (! $adaJadwalZona) {
            throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404);
        }

        // Dibungkus sama seperti MobileReguController::show, tanpa tugas milik pemanggil.
        return ApiResponse::data(PenentuRegu::ringkasan($periode, $tanggal, $zona) + ['tugas_saya_id' => null]);
    }
}
