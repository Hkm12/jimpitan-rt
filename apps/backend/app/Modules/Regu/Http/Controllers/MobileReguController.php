<?php

namespace App\Modules\Regu\Http\Controllers;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Regu\Support\PenentuRegu;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Ringkasan regu untuk HP petugas (K-36): anggota & totalnya, rumah sudah/belum ditarik dan
 * pencatatnya, total uang regu. Dipanggil berkala (±15 detik) saat layar regu terbuka (A-108).
 */
class MobileReguController extends Controller
{
    public function show(Request $request, TugasPetugas $tugas): JsonResponse
    {
        if ($tugas->petugas_id !== $request->user()->petugas?->id) {
            throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404);
        }

        $kunci = PenentuRegu::kunciDariTugas($tugas->load('periode'));
        $zona = $kunci['zona_id'] === null ? null : Zona::withTrashed()->findOrFail($kunci['zona_id']);

        return ApiResponse::data(PenentuRegu::ringkasan($tugas->periode, $kunci['tanggal'], $zona) + ['tugas_saya_id' => $tugas->id]);
    }
}
