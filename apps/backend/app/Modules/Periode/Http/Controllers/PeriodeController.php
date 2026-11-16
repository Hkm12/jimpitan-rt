<?php

namespace App\Modules\Periode\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Periode\Actions\BuatPeriodeAction;
use App\Modules\Periode\Actions\TutupPeriodeAction;
use App\Modules\Periode\Http\Resources\PeriodeResource;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Http\Resources\RumahResource;
use App\Modules\Rumah\Models\Rumah;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** WA-09: Periode jimpitan mingguan. */
class PeriodeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $this->denganRingkasan(PeriodeJimpitan::query())
            ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status))
            ->orderByDesc('tanggal_mulai')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, PeriodeResource::class);
    }

    /** Membuat periode untuk minggu yang memuat "tanggal" (default: hari ini WIB). */
    public function store(Request $request, BuatPeriodeAction $buatPeriode): JsonResponse
    {
        $data = $request->validate(['tanggal' => ['sometimes', 'date_format:Y-m-d']]);
        $tanggal = isset($data['tanggal']) ? CarbonImmutable::parse($data['tanggal']) : WaktuServer::hariIni();

        ['periode' => $periode, 'baru' => $baru] = $buatPeriode($tanggal, $request->user());

        return ApiResponse::data(new PeriodeResource($periode), $baru ? 201 : 200);
    }

    public function show(PeriodeJimpitan $periode): JsonResponse
    {
        $periode = $this->denganRingkasan(PeriodeJimpitan::query())->findOrFail($periode->id);

        return ApiResponse::data(new PeriodeResource($periode));
    }

    public function tutup(Request $request, PeriodeJimpitan $periode, TutupPeriodeAction $tutup): JsonResponse
    {
        return ApiResponse::data(new PeriodeResource($tutup($periode, $request->user())));
    }

    /** Rumah aktif yang belum memiliki pencatatan aktif pada periode ini (A-26). */
    public function rumahBelumDicatat(Request $request, PeriodeJimpitan $periode): JsonResponse
    {
        $data = Rumah::query()
            ->with('zona')
            ->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
            ->whereNotExists(fn ($q) => $q->selectRaw('1')->from('pencatatan_jimpitan as p')
                ->whereColumn('p.rumah_id', 'rumah.id')
                ->where('p.periode_id', $periode->id)
                ->where('p.status_data', StatusData::Aktif->value))
            ->when($request->query('zona_id'), fn ($q, $zona) => $q->where('zona_id', $zona))
            ->orderBy('kode_rumah')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, RumahResource::class);
    }

    /**
     * @param  Builder<PeriodeJimpitan>  $query
     * @return Builder<PeriodeJimpitan>
     */
    private function denganRingkasan(Builder $query): Builder
    {
        $aktif = StatusData::Aktif->value;
        $konflik = StatusData::Konflik->value;

        return $query->select('periode_jimpitan.*')
            ->selectSub(fn ($q) => $q->from('pencatatan_jimpitan')->whereColumn('periode_id', 'periode_jimpitan.id')
                ->where('status_data', $aktif)->selectRaw('count(*)'), 'jumlah_tercatat')
            ->selectSub(fn ($q) => $q->from('pencatatan_jimpitan')->whereColumn('periode_id', 'periode_jimpitan.id')
                ->where('status_data', $aktif)->selectRaw('coalesce(sum(nominal_diterima), 0)'), 'total_diterima')
            ->selectSub(fn ($q) => $q->from('pencatatan_jimpitan')->whereColumn('periode_id', 'periode_jimpitan.id')
                ->where('status_data', $konflik)->selectRaw('count(*)'), 'jumlah_konflik');
    }
}
