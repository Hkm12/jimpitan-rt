<?php

namespace App\Modules\Pengguna\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Pengguna\Actions\BuatPetugasAction;
use App\Modules\Pengguna\Actions\CabutSemuaAksesAction;
use App\Modules\Pengguna\Actions\ResetPasswordAction;
use App\Modules\Pengguna\Http\Requests\SimpanPetugasRequest;
use App\Modules\Pengguna\Http\Resources\PetugasResource;
use App\Modules\Pengguna\Models\Petugas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;

/** WA-04: Manajemen petugas. */
class PetugasController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = Petugas::query()
            ->with(['user', 'rumah', 'zona', 'zonaDipimpin'])
            ->join('users', 'users.id', '=', 'petugas.user_id')
            ->select('petugas.*')
            ->when($request->query('cari'), fn ($q, $cari) => $q->where(fn ($q) => $q
                ->whereRaw('users.nama ILIKE ?', ["%{$cari}%"])
                ->orWhereRaw('users.username ILIKE ?', ["%{$cari}%"])
                ->orWhereRaw('petugas.kode_petugas ILIKE ?', ["%{$cari}%"])))
            ->when($request->has('aktif'), fn ($q) => $q->where('users.aktif', $request->boolean('aktif')))
            ->orderBy('petugas.kode_petugas')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, PetugasResource::class);
    }

    public function store(SimpanPetugasRequest $request, BuatPetugasAction $buatPetugas): JsonResponse
    {
        $petugas = $buatPetugas($request->validated(), $request->user());

        return ApiResponse::data(new PetugasResource($petugas->load(['rumah', 'zona', 'zonaDipimpin'])), 201);
    }

    public function show(Petugas $petugas): JsonResponse
    {
        return ApiResponse::data(new PetugasResource($petugas->load(['user', 'rumah', 'zona', 'zonaDipimpin', 'perangkatAktif'])));
    }

    public function update(SimpanPetugasRequest $request, Petugas $petugas, CabutSemuaAksesAction $cabutAkses): JsonResponse
    {
        DB::transaction(function () use ($request, $petugas, $cabutAkses) {
            $data = $request->validated();
            $user = $petugas->user;

            $sebelumPetugas = $petugas->getOriginal();
            $petugas->fill(Arr::only($data, ['kode_petugas', 'no_hp', 'rumah_id', 'zona_id', 'catatan']))->save();
            AuditLogger::catatPerubahan('petugas.ubah', $petugas, $sebelumPetugas);

            $sebelumUser = $user->getOriginal();
            $dinonaktifkan = array_key_exists('aktif', $data) && ! $data['aktif'] && $user->aktif;
            $user->fill(Arr::only($data, ['nama', 'email', 'aktif']))->save();
            AuditLogger::catatPerubahan('petugas.ubah_akun', $user, $sebelumUser);

            if ($dinonaktifkan) {
                $cabutAkses($user, $request->user());
            }
        });

        return ApiResponse::data(new PetugasResource($petugas->refresh()->load(['user', 'rumah', 'zona', 'zonaDipimpin'])));
    }

    public function destroy(Request $request, Petugas $petugas, CabutSemuaAksesAction $cabutAkses): JsonResponse
    {
        DB::transaction(function () use ($request, $petugas, $cabutAkses) {
            $user = $petugas->user;
            $cabutAkses($user, $request->user());
            $user->forceFill(['aktif' => false])->save();
            $petugas->delete();
            $user->delete();
            AuditLogger::catat('petugas.hapus', $petugas, ['kode_petugas' => $petugas->kode_petugas, 'username' => $user->username]);
        });

        return ApiResponse::kosong();
    }

    public function resetPassword(Request $request, Petugas $petugas, ResetPasswordAction $reset): JsonResponse
    {
        $data = $request->validate(['password_baru' => ['required', 'string', Password::defaults()]]);
        $reset($petugas->user, $data['password_baru'], $request->user());

        return ApiResponse::data(new PetugasResource($petugas->refresh()->load(['user', 'rumah'])));
    }
}
