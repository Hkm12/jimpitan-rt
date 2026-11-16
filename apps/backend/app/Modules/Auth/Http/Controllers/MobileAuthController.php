<?php

namespace App\Modules\Auth\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Auth\Actions\GantiPasswordAction;
use App\Modules\Auth\Actions\LoginMobileAction;
use App\Modules\Auth\Actions\VerifikasiKredensialAction;
use App\Modules\Auth\Http\Requests\GantiPasswordRequest;
use App\Modules\Auth\Http\Requests\LoginMobileRequest;
use App\Modules\Auth\Http\Resources\ProfilResource;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\Perangkat;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Autentikasi aplikasi Android dengan token Sanctum. Hanya Petugas (K-05).
 */
class MobileAuthController extends Controller
{
    public function login(LoginMobileRequest $request, VerifikasiKredensialAction $verifikasi, LoginMobileAction $loginMobile): JsonResponse
    {
        $this->pastikanVersiDidukung($request->validated('versi_aplikasi'));

        $user = $verifikasi($request->validated('username'), $request->validated('password'), Peran::Petugas, 'android');

        ['token' => $token, 'perangkat' => $perangkat] = $loginMobile(
            $user,
            $request->only(['device_id', 'nama_perangkat', 'versi_aplikasi']),
            $request->boolean('paksa'),
        );

        return ApiResponse::data([
            'token' => $token->plainTextToken,
            'kedaluwarsa_at' => WaktuServer::iso($token->accessToken->expires_at),
            'perangkat_id' => $perangkat->id,
            'pengguna' => (new ProfilResource($user->load('petugas')))->resolve($request),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        /** @var Perangkat $perangkat */
        $perangkat = $request->attributes->get('perangkat');
        $perangkat->cabut($request->user());
        AuditLogger::catat('auth.logout', $request->user(), null, ['kanal' => 'android', 'perangkat_id' => $perangkat->id]);

        return ApiResponse::kosong();
    }

    public function saya(Request $request): JsonResponse
    {
        return ApiResponse::data(new ProfilResource($request->user()->load('petugas')));
    }

    public function gantiPassword(GantiPasswordRequest $request, GantiPasswordAction $gantiPassword): JsonResponse
    {
        $gantiPassword(
            $request->user(),
            $request->validated('password_lama'),
            $request->validated('password_baru'),
            $request->user()->currentAccessToken()->getKey(),
            null,
        );

        return ApiResponse::data(new ProfilResource($request->user()->refresh()->load('petugas')));
    }

    private function pastikanVersiDidukung(?string $versi): void
    {
        $minimum = (string) DaftarPengaturan::ambil('mobile.versi_minimum');

        if ($versi !== null && version_compare($versi, $minimum, '<')) {
            throw new AturanBisnisException(
                'VERSI_APLIKASI_USANG',
                "Versi aplikasi {$versi} sudah tidak didukung. Perbarui ke versi {$minimum} atau lebih baru.",
                426,
                ['versi_minimum' => $minimum],
            );
        }
    }
}
