<?php

namespace App\Modules\Regu\Http\Controllers;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Regu\Actions\SerahkanReguAction;
use App\Modules\Regu\Models\SerahanRegu;
use App\Modules\Regu\Support\PenentuRegu;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Ringkasan regu untuk HP petugas (K-36): anggota & totalnya, rumah sudah/belum ditarik dan
 * pencatatnya, total uang regu. Dipanggil berkala (±15 detik) saat layar regu terbuka (A-108).
 *
 * Tambahan desain 2026-12-08: penyerahan bersama (Serahkan Regu) dan foto dokumentasi regu.
 */
class MobileReguController extends Controller
{
    public function show(Request $request, TugasPetugas $tugas): JsonResponse
    {
        $this->pastikanTugasSaya($request, $tugas);

        $kunci = PenentuRegu::kunciDariTugas($tugas->load('periode'));
        $zona = $kunci['zona_id'] === null ? null : Zona::withTrashed()->findOrFail($kunci['zona_id']);

        return ApiResponse::data(PenentuRegu::ringkasan($tugas->periode, $kunci['tanggal'], $zona) + ['tugas_saya_id' => $tugas->id]);
    }

    /**
     * Serahkan Regu: boleh ditekan anggota mana pun setelah semua rumah selesai ditarik.
     * Mengembalikan ringkasan regu terbaru (termasuk catatan serahannya).
     */
    public function serahkan(Request $request, TugasPetugas $tugas, SerahkanReguAction $serahkanRegu): JsonResponse
    {
        $this->pastikanTugasSaya($request, $tugas);

        $serahkanRegu($tugas, $request->user()->petugas);

        $kunci = PenentuRegu::kunciDariTugas($tugas->load('periode'));
        $zona = $kunci['zona_id'] === null ? null : Zona::withTrashed()->findOrFail($kunci['zona_id']);

        return ApiResponse::data(PenentuRegu::ringkasan($tugas->periode, $kunci['tanggal'], $zona) + ['tugas_saya_id' => $tugas->id]);
    }

    /**
     * Foto dokumentasi regu (opsional, tidak pernah menghalangi penyerahan): ditempel pada
     * catatan serahan terbaru regu. Kompresi dilakukan aplikasi di HP (maks ±1600px, JPEG);
     * server memvalidasi berkas (pola lampiran kas: jpg/png, maks 5MB) dan menyimpannya
     * di disk privat.
     */
    public function unggahFoto(Request $request, TugasPetugas $tugas, SerahkanReguAction $serahkanRegu): JsonResponse
    {
        $this->pastikanTugasSaya($request, $tugas);
        $data = $request->validate([
            'foto' => ['required', 'file', 'mimes:jpg,jpeg,png', 'max:5120'],
        ]);

        $serahan = $serahkanRegu->serahanUntukFoto($tugas, $request->user()->petugas);

        $path = $data['foto']->store('foto-regu/'.$serahan->periode_id, 'local');
        if ($serahan->foto_path !== null) {
            Storage::disk('local')->delete($serahan->foto_path);
        }
        $serahan->forceFill(['foto_path' => $path])->save();

        return ApiResponse::data(['serahan_id' => $serahan->id, 'ada_foto' => true]);
    }

    /** Foto regu terbaru untuk regu dari tugas ini (hanya anggota regu — tugas harus milik pemanggil). */
    public function lihatFoto(Request $request, TugasPetugas $tugas): StreamedResponse
    {
        $this->pastikanTugasSaya($request, $tugas);

        $kunci = PenentuRegu::kunciDariTugas($tugas);
        $serahan = SerahanRegu::query()
            ->where('periode_id', $kunci['periode_id'])->whereDate('tanggal_tugas', $kunci['tanggal'])
            ->when($kunci['zona_id'], fn ($q) => $q->where('zona_id', $kunci['zona_id']), fn ($q) => $q->whereNull('zona_id'))
            ->whereNotNull('foto_path')
            ->orderByDesc('created_at')->first();

        if ($serahan === null || ! Storage::disk('local')->exists($serahan->foto_path)) {
            throw new AturanBisnisException('FOTO_TIDAK_ADA', 'Regu ini belum memiliki foto dokumentasi.', 404);
        }

        return Storage::disk('local')->response($serahan->foto_path);
    }

    private function pastikanTugasSaya(Request $request, TugasPetugas $tugas): void
    {
        if ($tugas->petugas_id !== $request->user()->petugas?->id) {
            throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404);
        }
    }
}
