<?php

namespace App\Modules\Verifikasi\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Jadwal\Http\Resources\TugasResource;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Kas\Http\Resources\KasResource;
use App\Modules\Verifikasi\Actions\VerifikasiTugasAction;
use App\Modules\Verifikasi\Enums\KeputusanVerifikasi;
use App\Modules\Verifikasi\Http\Resources\VerifikasiResource;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** WA-10: Verifikasi hasil tugas. */
class VerifikasiController extends Controller
{
    public function riwayat(TugasPetugas $tugas): JsonResponse
    {
        $riwayat = VerifikasiTugas::query()->with('admin')->where('tugas_id', $tugas->id)->latest('created_at')->get();

        return ApiResponse::data(VerifikasiResource::collection($riwayat));
    }

    public function verifikasi(Request $request, TugasPetugas $tugas, VerifikasiTugasAction $verifikasi): JsonResponse
    {
        $data = $request->validate([
            'keputusan' => ['required', Rule::enum(KeputusanVerifikasi::class)],
            'uang_diterima_admin' => ['nullable', 'integer', 'min:0', 'max:100000000'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        $hasil = $verifikasi(
            $tugas,
            KeputusanVerifikasi::from($data['keputusan']),
            isset($data['uang_diterima_admin']) ? (int) $data['uang_diterima_admin'] : null,
            $data['catatan'] ?? null,
            $request->user(),
        );

        return ApiResponse::data([
            'tugas' => (new TugasResource($hasil['tugas']->load(['jadwal', 'petugas.user'])))->resolve($request),
            'verifikasi' => (new VerifikasiResource($hasil['verifikasi']->load('admin')))->resolve($request),
            'kas' => $hasil['kas'] === null ? null : (new KasResource($hasil['kas']->load('kategori')))->resolve($request),
        ]);
    }
}
