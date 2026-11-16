<?php

namespace App\Modules\Pengguna\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Pengguna\Actions\CabutSemuaAksesAction;
use App\Modules\Pengguna\Actions\ResetPasswordAction;
use App\Modules\Pengguna\Actions\UbahStatusSuperAdminAction;
use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Http\Requests\SimpanSuperAdminRequest;
use App\Modules\Pengguna\Http\Resources\SuperAdminResource;
use App\Modules\Pengguna\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;

/** WA-05: Manajemen akun Super Admin. Semua Super Admin memiliki hak sama (K-03). */
class SuperAdminController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = User::query()
            ->where('peran', Peran::SuperAdmin->value)
            ->when($request->query('cari'), fn ($q, $cari) => $q->where(fn ($q) => $q
                ->whereRaw('nama ILIKE ?', ["%{$cari}%"])
                ->orWhereRaw('username ILIKE ?', ["%{$cari}%"])))
            ->when($request->has('aktif'), fn ($q) => $q->where('aktif', $request->boolean('aktif')))
            ->orderBy('nama')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, SuperAdminResource::class);
    }

    public function store(SimpanSuperAdminRequest $request): JsonResponse
    {
        $admin = User::create($request->validated() + [
            'peran' => Peran::SuperAdmin,
            'wajib_ganti_password' => true,
        ]);
        AuditLogger::catat('super_admin.buat', $admin, null, $admin->toArray());

        return ApiResponse::data(new SuperAdminResource($admin), 201);
    }

    public function show(User $pengguna): JsonResponse
    {
        return ApiResponse::data(new SuperAdminResource($pengguna));
    }

    public function update(SimpanSuperAdminRequest $request, User $pengguna, UbahStatusSuperAdminAction $penjaga, CabutSemuaAksesAction $cabutAkses): JsonResponse
    {
        DB::transaction(function () use ($request, $pengguna, $penjaga, $cabutAkses) {
            $sebelum = $pengguna->getOriginal();
            $dinonaktifkan = $request->has('aktif') && ! $request->boolean('aktif') && $pengguna->aktif;

            if ($dinonaktifkan) {
                $penjaga->pastikanBoleh($pengguna, $request->user());
            }

            $pengguna->fill($request->validated())->save();

            if ($dinonaktifkan) {
                $cabutAkses($pengguna, $request->user());
            }
            AuditLogger::catatPerubahan('super_admin.ubah', $pengguna, $sebelum);
        });

        return ApiResponse::data(new SuperAdminResource($pengguna));
    }

    public function destroy(Request $request, User $pengguna, UbahStatusSuperAdminAction $penjaga, CabutSemuaAksesAction $cabutAkses): JsonResponse
    {
        DB::transaction(function () use ($request, $pengguna, $penjaga, $cabutAkses) {
            $penjaga->pastikanBoleh($pengguna, $request->user());
            $cabutAkses($pengguna, $request->user());
            $pengguna->forceFill(['aktif' => false])->save();
            $pengguna->delete();
            AuditLogger::catat('super_admin.hapus', $pengguna, ['username' => $pengguna->username]);
        });

        return ApiResponse::kosong();
    }

    public function resetPassword(Request $request, User $pengguna, ResetPasswordAction $reset): JsonResponse
    {
        $data = $request->validate(['password_baru' => ['required', 'string', Password::defaults()]]);
        $reset($pengguna, $data['password_baru'], $request->user());

        return ApiResponse::data(new SuperAdminResource($pengguna->refresh()));
    }
}
