<?php

namespace App\Core\Exceptions;

use App\Core\Http\Responses\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\JsonResponse;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

/**
 * Menerjemahkan exception menjadi format error API standar:
 * { "error": { "kode": "...", "pesan": "...", "detail": {...} } }
 */
final class PenerjemahException
{
    public static function render(Throwable $e): JsonResponse
    {
        return match (true) {
            $e instanceof AturanBisnisException => ApiResponse::error($e->kode, $e->getMessage(), $e->status, $e->detail),
            $e instanceof ValidationException => ApiResponse::error(
                'VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422, $e->errors()
            ),
            $e instanceof AuthenticationException => ApiResponse::error(
                'TIDAK_TERAUTENTIKASI', 'Silakan login terlebih dahulu.', 401
            ),
            $e instanceof AccessDeniedHttpException => ApiResponse::error(
                'AKSES_DITOLAK', 'Anda tidak memiliki akses untuk tindakan ini.', 403
            ),
            $e instanceof NotFoundHttpException => ApiResponse::error(
                'TIDAK_DITEMUKAN', 'Data atau alamat yang diminta tidak ditemukan.', 404
            ),
            $e instanceof MethodNotAllowedHttpException => ApiResponse::error(
                'METODE_TIDAK_DIIZINKAN', 'Metode HTTP tidak diizinkan untuk alamat ini.', 405
            ),
            $e instanceof ThrottleRequestsException => ApiResponse::error(
                'TERLALU_BANYAK_PERMINTAAN', 'Terlalu banyak percobaan. Silakan coba lagi sebentar lagi.', 429
            )->withHeaders($e->getHeaders()),
            $e instanceof TokenMismatchException,
            $e instanceof HttpExceptionInterface && $e->getStatusCode() === 419 => ApiResponse::error(
                'CSRF_TIDAK_VALID', 'Sesi kedaluwarsa. Muat ulang halaman lalu coba lagi.', 419
            ),
            $e instanceof HttpExceptionInterface => ApiResponse::error(
                'KESALAHAN_HTTP', $e->getMessage() ?: 'Permintaan tidak dapat diproses.', $e->getStatusCode()
            ),
            default => ApiResponse::error(
                'KESALAHAN_SERVER',
                config('app.debug') ? $e->getMessage() : 'Terjadi kesalahan pada server.',
                500
            ),
        };
    }
}
