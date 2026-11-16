<?php

namespace App\Core\Http\Middleware;

use App\Core\Exceptions\AturanBisnisException;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * Memastikan akun aktif dan sudah mengganti password awal (A-60).
 * Rute bernama "*.auth.*" tetap boleh diakses agar pengguna bisa melihat profil, logout, dan ganti password.
 */
class PastikanAkunSiap
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && ! $user->aktif) {
            $token = $user->currentAccessToken();
            if ($token instanceof PersonalAccessToken) {
                $token->delete();
            } elseif ($request->hasSession()) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
            }

            throw new AturanBisnisException('AKUN_NONAKTIF', 'Akun Anda sudah dinonaktifkan. Hubungi pengurus RT.', 403);
        }

        if ($user !== null && $user->wajib_ganti_password && ! $request->routeIs('*.auth.*')) {
            throw new AturanBisnisException('WAJIB_GANTI_PASSWORD', 'Anda wajib mengganti password terlebih dahulu.', 403);
        }

        return $next($request);
    }
}
