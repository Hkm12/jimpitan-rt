<?php

namespace App\Modules\Denda\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Denda\Actions\TerbitkanDendaAction;
use App\Modules\Denda\Actions\UbahStatusDendaAction;
use App\Modules\Denda\Enums\StatusDenda;
use App\Modules\Denda\Http\Resources\DendaResource;
use App\Modules\Denda\Models\DendaPetugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Denda petugas tidak hadir untuk Web Admin (K-37). */
class DendaController extends Controller
{
    private const RELASI = ['periode', 'petugas.user', 'jadwal.zona', 'kas', 'pembebas'];

    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate([
            'status' => ['sometimes', Rule::enum(StatusDenda::class)],
            'petugas_id' => ['sometimes', 'uuid'],
            'periode_id' => ['sometimes', 'uuid'],
        ]);

        $query = DendaPetugas::query()
            ->when($filter['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filter['petugas_id'] ?? null, fn ($q, $v) => $q->where('petugas_id', $v))
            ->when($filter['periode_id'] ?? null, fn ($q, $v) => $q->where('periode_id', $v));

        $ringkasan = (clone $query)->toBase()
            ->selectRaw("count(*) FILTER (WHERE status = 'belum_dibayar') AS jumlah_belum_dibayar")
            ->selectRaw("coalesce(sum(nominal) FILTER (WHERE status = 'belum_dibayar'), 0) AS total_belum_dibayar")
            ->selectRaw("coalesce(sum(nominal) FILTER (WHERE status = 'lunas'), 0) AS total_lunas")
            ->first();

        $data = $query->with(self::RELASI)
            ->orderByRaw("status = 'belum_dibayar' DESC")->orderByDesc('tanggal_tugas')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return response()->json([
            'data' => DendaResource::collection($data->getCollection())->resolve($request),
            'meta' => [
                'halaman' => $data->currentPage(), 'per_halaman' => $data->perPage(),
                'total' => $data->total(), 'total_halaman' => $data->lastPage(),
                'ringkasan' => [
                    'jumlah_belum_dibayar' => (int) $ringkasan->jumlah_belum_dibayar,
                    'total_belum_dibayar' => (int) $ringkasan->total_belum_dibayar,
                    'total_lunas' => (int) $ringkasan->total_lunas,
                ],
            ],
        ]);
    }

    /** Terbitkan denda yang jatuh tempo sekarang (selain otomatis harian). */
    public function proses(Request $request, TerbitkanDendaAction $terbitkan): JsonResponse
    {
        return ApiResponse::data($terbitkan($request->user()));
    }

    public function bayar(Request $request, DendaPetugas $denda, UbahStatusDendaAction $aksi): JsonResponse
    {
        $data = $request->validate(['tanggal' => ['sometimes', 'date_format:Y-m-d']]);
        $denda = $aksi->bayar($denda, $data['tanggal'] ?? WaktuServer::hariIni()->toDateString(), $request->user());

        return ApiResponse::data(new DendaResource($denda->load(self::RELASI)));
    }

    public function bebaskan(Request $request, DendaPetugas $denda, UbahStatusDendaAction $aksi): JsonResponse
    {
        $data = $request->validate(['alasan' => ['required', 'string', 'max:255']]);

        return ApiResponse::data(new DendaResource($aksi->bebaskan($denda, $data['alasan'], $request->user())->load(self::RELASI)));
    }
}
