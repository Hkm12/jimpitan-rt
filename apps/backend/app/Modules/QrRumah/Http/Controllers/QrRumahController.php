<?php

namespace App\Modules\QrRumah\Http\Controllers;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\QrRumah\Actions\BuatQrRumahAction;
use App\Modules\QrRumah\Actions\CabutQrRumahAction;
use App\Modules\QrRumah\Enums\StatusQr;
use App\Modules\QrRumah\Http\Resources\QrRumahResource;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** WA-08: Pengelolaan QR rumah. Cetak label PDF dikerjakan di Tahap 3 (Web Admin). */
class QrRumahController extends Controller
{
    public function riwayat(Rumah $rumah): JsonResponse
    {
        $qr = $rumah->qr()->orderByDesc('versi')->get();

        return ApiResponse::data(QrRumahResource::collection($qr));
    }

    /** Membuat QR baru (atau mengganti QR lama) untuk satu rumah. */
    public function buat(Request $request, Rumah $rumah, BuatQrRumahAction $buatQr): JsonResponse
    {
        $data = $request->validate(['alasan' => ['sometimes', 'nullable', 'string', 'max:255']]);
        $qr = $buatQr($rumah, $request->user(), $data['alasan'] ?? null);

        return ApiResponse::data(new QrRumahResource($qr), 201);
    }

    /** Membuat QR untuk semua rumah (bukan tidak_aktif) yang belum memiliki QR aktif. */
    public function buatMassal(Request $request, BuatQrRumahAction $buatQr): JsonResponse
    {
        $hasil = DB::transaction(function () use ($request, $buatQr) {
            return Rumah::query()
                ->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
                ->whereDoesntHave('qrAktif')
                ->orderBy('kode_rumah')
                ->get()
                ->map(fn (Rumah $rumah) => $buatQr($rumah, $request->user()));
        });

        return ApiResponse::data([
            'jumlah_dibuat' => $hasil->count(),
            'qr' => QrRumahResource::collection($hasil)->resolve($request),
        ], 201);
    }

    public function cabut(Request $request, QrRumah $qr, CabutQrRumahAction $cabutQr): JsonResponse
    {
        $data = $request->validate(['alasan' => ['required', 'string', 'max:255']]);

        if ($qr->status === StatusQr::Dicabut) {
            throw new AturanBisnisException('QR_SUDAH_DICABUT', 'QR ini sudah dicabut sebelumnya.');
        }

        $qr = DB::transaction(fn () => $cabutQr->cabut($qr, $data['alasan'], $request->user()));

        return ApiResponse::data(new QrRumahResource($qr));
    }
}
