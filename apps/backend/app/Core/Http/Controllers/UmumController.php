<?php

namespace App\Core\Http\Controllers;

use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

/** Endpoint umum tanpa login. Respons dibuat seminimal mungkin. */
class UmumController extends Controller
{
    /** Waktu server untuk menghitung offset di Android (K-30). */
    public function waktuServer(): JsonResponse
    {
        $sekarang = WaktuServer::sekarang();

        return ApiResponse::data([
            'waktu_server' => WaktuServer::iso($sekarang),
            'epoch_ms' => (int) $sekarang->getPreciseTimestamp(3),
            'zona_waktu' => WaktuServer::zona(),
            'ntp_sinkron' => WaktuServer::statusNtp(),
        ]);
    }

    public function health(): JsonResponse
    {
        try {
            DB::select('select 1');
            $database = true;
        } catch (Throwable) {
            $database = false;
        }

        $ntp = WaktuServer::statusNtp();
        $sehat = $database && $ntp !== false;

        return response()->json(['data' => [
            'status' => $sehat ? 'sehat' : 'gangguan',
            'database' => $database,
            'ntp_sinkron' => $ntp,
        ]], $sehat ? 200 : 503);
    }

    /** Versi minimum aplikasi Android. */
    public function versiMobile(): JsonResponse
    {
        return ApiResponse::data(['versi_minimum' => DaftarPengaturan::ambil('mobile.versi_minimum')]);
    }
}
