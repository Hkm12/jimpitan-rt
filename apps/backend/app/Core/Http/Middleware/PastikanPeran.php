<?php

namespace App\Core\Http\Middleware;

use App\Core\Exceptions\AturanBisnisException;
use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Membatasi rute untuk peran tertentu (K-04, K-05). Pemakaian: ->middleware('peran:super_admin')
 */
class PastikanPeran
{
    public function handle(Request $request, Closure $next, string ...$peran): Response
    {
        $user = $request->user();
        if ($user === null) {
            throw new AuthenticationException;
        }

        if (! in_array($user->peran->value, $peran, true)) {
            throw new AturanBisnisException('PERAN_TIDAK_SESUAI', 'Akun Anda tidak memiliki akses ke fitur ini.', 403);
        }

        return $next($request);
    }
}
