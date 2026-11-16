<?php

namespace App\Modules\Jimpitan\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Jimpitan\Actions\BatalkanPencatatanAction;
use App\Modules\Jimpitan\Actions\SelesaikanKonflikAction;
use App\Modules\Jimpitan\Enums\MetodeInput;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Jimpitan\Http\Resources\PencatatanResource;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** WA-09: Pencatatan jimpitan (lihat, batalkan, selesaikan konflik). */
class PencatatanController extends Controller
{
    private const RELASI = ['periode', 'rumah', 'petugas.user'];

    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate([
            'periode_id' => ['sometimes', 'uuid'],
            'rumah_id' => ['sometimes', 'uuid'],
            'petugas_id' => ['sometimes', 'uuid'],
            'tugas_id' => ['sometimes', 'uuid'],
            'status' => ['sometimes', Rule::enum(StatusPencatatan::class)],
            'status_data' => ['sometimes', Rule::enum(StatusData::class)],
            'metode_input' => ['sometimes', Rule::enum(MetodeInput::class)],
        ]);

        $data = PencatatanJimpitan::query()->with(self::RELASI)
            ->where(function ($q) use ($filter) {
                foreach ($filter as $kolom => $nilai) {
                    $q->where($kolom, $nilai);
                }
            })
            ->orderByDesc('dicatat_at_perangkat')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, PencatatanResource::class);
    }

    public function show(PencatatanJimpitan $pencatatan): JsonResponse
    {
        return ApiResponse::data(new PencatatanResource($pencatatan->load(self::RELASI)));
    }

    public function batalkan(Request $request, PencatatanJimpitan $pencatatan, BatalkanPencatatanAction $batalkan): JsonResponse
    {
        $data = $request->validate(['alasan' => ['required', 'string', 'max:255']]);

        return ApiResponse::data(new PencatatanResource($batalkan($pencatatan, $data['alasan'], $request->user())->load(self::RELASI)));
    }

    public function selesaikanKonflik(Request $request, PencatatanJimpitan $pencatatan, SelesaikanKonflikAction $selesaikan): JsonResponse
    {
        $data = $request->validate(['catatan' => ['sometimes', 'nullable', 'string', 'max:255']]);

        return ApiResponse::data(new PencatatanResource($selesaikan($pencatatan, $request->user(), $data['catatan'] ?? null)->load(self::RELASI)));
    }
}
