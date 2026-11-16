<?php

namespace App\Core\Http\Middleware;

use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Pengguna\Models\Perangkat;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

/**
 * Khusus rute Android: token harus terikat ke perangkat yang belum dicabut (A-61, A-63)
 * dan header X-Device-Id harus cocok dengan perangkat tersebut.
 */
class PastikanPerangkatAktif
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->user()?->currentAccessToken();
        if (! $token instanceof PersonalAccessToken) {
            throw new AturanBisnisException('TIDAK_TERAUTENTIKASI', 'Silakan login dari aplikasi Android.', 401);
        }

        $perangkat = Perangkat::query()
            ->where('token_id', $token->getKey())
            ->whereNull('dicabut_at')
            ->first();

        if ($perangkat === null || $perangkat->device_id !== $request->header('X-Device-Id')) {
            $token->delete();
            throw new AturanBisnisException('TOKEN_DICABUT', 'Sesi perangkat ini sudah tidak berlaku. Silakan login kembali.', 401);
        }

        if ($perangkat->terakhir_dilihat_at === null || $perangkat->terakhir_dilihat_at->lt(now()->subMinutes(5))) {
            $perangkat->forceFill(['terakhir_dilihat_at' => now()])->saveQuietly();
        }

        $request->attributes->set('perangkat', $perangkat);

        return $next($request);
    }
}
