<?php

namespace App\Modules\Denda\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Denda\Enums\StatusDenda;
use App\Modules\Denda\Http\Resources\DendaResource;
use App\Modules\Denda\Models\DendaPetugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Denda milik petugas yang login (untuk ditampilkan di aplikasi Android). */
class MobileDendaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $denda = DendaPetugas::query()->with(['periode', 'jadwal.zona'])
            ->where('petugas_id', $request->user()->petugas->id)
            ->orderByDesc('tanggal_tugas')->limit(50)->get();

        return ApiResponse::data([
            'total_belum_dibayar' => (int) $denda->where('status', StatusDenda::BelumDibayar)->sum('nominal'),
            'denda' => DendaResource::collection($denda)->resolve($request),
        ]);
    }
}
