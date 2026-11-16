<?php

namespace App\Modules\Auth\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Auth\Actions\GantiPasswordAction;
use App\Modules\Auth\Actions\VerifikasiKredensialAction;
use App\Modules\Auth\Http\Requests\GantiPasswordRequest;
use App\Modules\Auth\Http\Requests\LoginRequest;
use App\Modules\Auth\Http\Resources\ProfilResource;
use App\Modules\Pengguna\Enums\Peran;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Autentikasi Web Admin dengan cookie sesi Sanctum (A-62). Hanya Super Admin (K-04).
 */
class AdminAuthController extends Controller
{
    public function login(LoginRequest $request, VerifikasiKredensialAction $verifikasi): JsonResponse
    {
        $user = $verifikasi($request->validated('username'), $request->validated('password'), Peran::SuperAdmin, 'web');

        Auth::guard('web')->login($user);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $user->forceFill(['login_terakhir_at' => now()])->save();
        AuditLogger::catat('auth.login', $user, null, ['kanal' => 'web'], $user);

        return ApiResponse::data(new ProfilResource($user));
    }

    public function logout(Request $request): JsonResponse
    {
        AuditLogger::catat('auth.logout', $request->user(), null, ['kanal' => 'web']);

        Auth::guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return ApiResponse::kosong();
    }

    public function saya(Request $request): JsonResponse
    {
        return ApiResponse::data(new ProfilResource($request->user()));
    }

    public function gantiPassword(GantiPasswordRequest $request, GantiPasswordAction $gantiPassword): JsonResponse
    {
        $gantiPassword(
            $request->user(),
            $request->validated('password_lama'),
            $request->validated('password_baru'),
            null,
            $request->hasSession() ? $request->session()->getId() : null,
        );

        return ApiResponse::data(new ProfilResource($request->user()->refresh()));
    }
}
