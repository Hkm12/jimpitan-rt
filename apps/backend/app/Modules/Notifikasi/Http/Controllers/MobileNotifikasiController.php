<?php

namespace App\Modules\Notifikasi\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Pengguna\Models\Perangkat;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Token FCM perangkat Android petugas (notifikasi tugas dari Admin).
 *
 * Perangkat diambil dari atribut request yang diisi middleware `perangkat.aktif`
 * (token Sanctum + header X-Device-Id), jadi petugas hanya bisa mengubah token
 * perangkatnya sendiri.
 */
class MobileNotifikasiController extends Controller
{
    /** POST /mobile/notifikasi/token — daftarkan/perbarui token FCM perangkat ini. */
    public function simpanToken(Request $request): JsonResponse
    {
        $data = $request->validate([
            'fcm_token' => ['required', 'string', 'max:4096'],
        ]);

        $perangkat = $this->perangkat($request);
        $perangkat->forceFill(['fcm_token' => $data['fcm_token'], 'fcm_token_at' => now()])->save();

        return ApiResponse::data(['tersimpan' => true]);
    }

    /** DELETE /mobile/notifikasi/token — cabut token (mis. saat logout). */
    public function hapusToken(Request $request): JsonResponse
    {
        $perangkat = $this->perangkat($request);
        $perangkat->forceFill(['fcm_token' => null, 'fcm_token_at' => null])->save();

        return ApiResponse::data(['tersimpan' => false]);
    }

    private function perangkat(Request $request): Perangkat
    {
        $perangkat = $request->attributes->get('perangkat');
        abort_unless($perangkat instanceof Perangkat, 401, 'Perangkat tidak dikenal.');

        return $perangkat;
    }
}
