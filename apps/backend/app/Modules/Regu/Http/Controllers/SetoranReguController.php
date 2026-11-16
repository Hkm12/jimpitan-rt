<?php

namespace App\Modules\Regu\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Regu\Actions\SetorReguAction;
use App\Modules\Regu\Http\Resources\SetoranReguResource;
use App\Modules\Regu\Models\SetoranRegu;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Setoran gabungan per regu ke bendahara (K-35). */
class SetoranReguController extends Controller
{
    private const RELASI = ['periode', 'zona', 'admin', 'kas', 'verifikasi.tugas.petugas.user'];

    public function index(Request $request): JsonResponse
    {
        $data = SetoranRegu::query()->with(self::RELASI)
            ->when($request->query('periode_id'), fn ($q, $v) => $q->where('periode_id', $v))
            ->orderByDesc('created_at')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, SetoranReguResource::class);
    }

    public function show(SetoranRegu $setoran): JsonResponse
    {
        return ApiResponse::data(new SetoranReguResource($setoran->load(self::RELASI)));
    }

    public function store(Request $request, SetorReguAction $setor): JsonResponse
    {
        $data = $request->validate([
            'periode_id' => ['required', 'uuid', Rule::exists('periode_jimpitan', 'id')],
            'tanggal_tugas' => ['required', 'date_format:Y-m-d'],
            'zona_id' => ['present', 'nullable', 'uuid', Rule::exists('zona', 'id')],
            'tugas_ids' => ['required', 'array', 'min:1', 'max:50'],
            'tugas_ids.*' => ['uuid', 'distinct'],
            'uang_diterima_admin' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        $setoran = $setor(
            PeriodeJimpitan::query()->findOrFail($data['periode_id']),
            $data['tanggal_tugas'],
            $data['zona_id'] === null ? null : Zona::withTrashed()->findOrFail($data['zona_id']),
            $data['tugas_ids'],
            (int) $data['uang_diterima_admin'],
            $data['catatan'] ?? null,
            $request->user(),
        );

        return ApiResponse::data(new SetoranReguResource($setoran->load(self::RELASI)), 201);
    }
}
