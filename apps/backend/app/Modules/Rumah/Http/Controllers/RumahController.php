<?php

namespace App\Modules\Rumah\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\QrRumah\Actions\CabutQrRumahAction;
use App\Modules\Rumah\Actions\ImporRumahAction;
use App\Modules\Rumah\Actions\SimpanRumahAction;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Http\Requests\SimpanRumahRequest;
use App\Modules\Rumah\Http\Resources\RiwayatNominalResource;
use App\Modules\Rumah\Http\Resources\RumahResource;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** WA-03: Manajemen rumah. */
class RumahController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate([
            'cari' => ['sometimes', 'nullable', 'string', 'max:100'],
            'zona_id' => ['sometimes', 'nullable', 'uuid'],
            'status_hunian' => ['sometimes', 'nullable', Rule::enum(StatusHunian::class)],
            'punya_qr' => ['sometimes', 'boolean'],
        ]);

        $data = Rumah::query()
            ->with(['zona', 'qrAktif'])
            ->when($filter['cari'] ?? null, fn ($q, $cari) => $q->where(fn ($q) => $q
                ->whereRaw('kode_rumah ILIKE ?', ["%{$cari}%"])
                ->orWhereRaw('alamat ILIKE ?', ["%{$cari}%"])
                ->orWhereRaw('nama_kepala_keluarga ILIKE ?', ["%{$cari}%"])))
            ->when($filter['zona_id'] ?? null, fn ($q, $zona) => $q->where('zona_id', $zona))
            ->when($filter['status_hunian'] ?? null, fn ($q, $status) => $q->where('status_hunian', $status))
            ->when(array_key_exists('punya_qr', $filter), fn ($q) => $request->boolean('punya_qr')
                ? $q->whereHas('qrAktif') : $q->whereDoesntHave('qrAktif'))
            ->orderBy('kode_rumah')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, RumahResource::class);
    }

    public function store(SimpanRumahRequest $request, SimpanRumahAction $simpan): JsonResponse
    {
        $rumah = $simpan(null, $request->validated(), $request->user());

        return ApiResponse::data(new RumahResource($rumah->load(['zona', 'qrAktif'])), 201);
    }

    public function show(Rumah $rumah): JsonResponse
    {
        return ApiResponse::data(new RumahResource($rumah->load(['zona', 'qrAktif'])));
    }

    public function update(SimpanRumahRequest $request, Rumah $rumah, SimpanRumahAction $simpan): JsonResponse
    {
        $rumah = $simpan($rumah, $request->validated(), $request->user());

        return ApiResponse::data(new RumahResource($rumah->load(['zona', 'qrAktif'])));
    }

    /** Soft delete; QR aktif ikut dicabut. Data pencatatan lama tetap utuh (A-04). */
    public function destroy(Request $request, Rumah $rumah, CabutQrRumahAction $cabutQr): JsonResponse
    {
        DB::transaction(function () use ($request, $rumah, $cabutQr) {
            $cabutQr($rumah, 'Rumah dihapus', $request->user());
            $rumah->delete();
            AuditLogger::catat('rumah.hapus', $rumah, ['kode_rumah' => $rumah->kode_rumah]);
        });

        return ApiResponse::kosong();
    }

    /** Impor CSV (A-86). `pratinjau=1` hanya memeriksa tanpa menyimpan. */
    public function impor(Request $request, ImporRumahAction $impor): JsonResponse
    {
        $data = $request->validate([
            'berkas' => ['required', 'file', 'mimes:csv,txt', 'max:1024'],
            'pratinjau' => ['sometimes', 'boolean'],
        ]);

        $hasil = $impor($data['berkas']->get(), $request->boolean('pratinjau'), $request->user());

        return ApiResponse::data($hasil, $hasil['galat'] === [] ? 200 : 422);
    }

    public function riwayatNominal(Rumah $rumah): JsonResponse
    {
        return ApiResponse::data(RiwayatNominalResource::collection($rumah->riwayatNominal()->with('pengubah')->get()));
    }
}
