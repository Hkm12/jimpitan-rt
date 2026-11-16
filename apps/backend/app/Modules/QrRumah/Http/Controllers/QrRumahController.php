<?php

namespace App\Modules\QrRumah\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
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

/** WA-08: Pengelolaan QR rumah. Label dicetak dari Web Admin memakai data endpoint label (A-98). */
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

    /**
     * Data label QR untuk dicetak dari Web Admin (A-98): kode, alamat, zona, isi QR.
     * Filter: zona_id, rumah_id[] (default: semua QR aktif).
     */
    public function label(Request $request): JsonResponse
    {
        $data = $request->validate([
            'zona_id' => ['sometimes', 'uuid'],
            'rumah_id' => ['sometimes', 'array', 'max:500'],
            'rumah_id.*' => ['uuid'],
            'belum_dicetak' => ['sometimes', 'boolean'],
        ]);

        $qr = QrRumah::query()->with('rumah.zona')
            ->where('status', StatusQr::Aktif->value)
            ->whereHas('rumah', fn ($q) => $q
                ->when($data['zona_id'] ?? null, fn ($q, $v) => $q->where('zona_id', $v))
                ->when($data['rumah_id'] ?? null, fn ($q, $v) => $q->whereIn('id', $v)))
            ->when($request->boolean('belum_dicetak'), fn ($q) => $q->whereNull('dicetak_at'))
            ->get()
            ->sortBy(fn (QrRumah $q) => $q->rumah->kode_rumah)
            ->values();

        return ApiResponse::data([
            'rt' => DaftarPengaturan::ambil('rt.nama'),
            'label' => $qr->map(fn (QrRumah $q) => [
                'qr_id' => $q->id,
                'rumah_id' => $q->rumah_id,
                'kode_rumah' => $q->rumah->kode_rumah,
                'alamat' => $q->rumah->alamat,
                'zona' => $q->rumah->zona?->nama,
                'versi' => $q->versi,
                'isi_qr' => $q->isiQr(),
                'dicetak_at' => WaktuServer::iso($q->dicetak_at),
            ]),
        ]);
    }

    public function tandaiDicetak(Request $request): JsonResponse
    {
        $data = $request->validate(['qr_id' => ['required', 'array', 'min:1', 'max:500'], 'qr_id.*' => ['uuid']]);

        $jumlah = QrRumah::query()->whereIn('id', $data['qr_id'])->where('status', StatusQr::Aktif->value)
            ->update(['dicetak_at' => now(), 'updated_at' => now()]);
        AuditLogger::catat('qr.dicetak', 'qr_rumah', null, ['jumlah' => $jumlah]);

        return ApiResponse::data(['jumlah' => $jumlah]);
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
