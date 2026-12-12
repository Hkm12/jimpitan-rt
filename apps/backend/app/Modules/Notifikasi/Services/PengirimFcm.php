<?php

namespace App\Modules\Notifikasi\Services;

use App\Modules\Notifikasi\Contracts\PengirimPush;
use App\Modules\Pengguna\Models\Perangkat;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Pengirim push lewat FCM HTTP v1 (Firebase Cloud Messaging).
 *
 * Kredensial dibaca dari config `jimpitan.fcm` (env FCM_PROJECT_ID + FCM_CREDENTIALS,
 * berkas JSON service account Firebase). Bila belum diisi, pengiriman DILEWATI dengan aman
 * (hanya log) — fitur notifikasi menyala otomatis begitu kredensial dipasang,
 * lihat PANDUAN-NOTIFIKASI.md. Kelas ini tidak pernah melempar pengecualian.
 */
final class PengirimFcm implements PengirimPush
{
    /** Channel Android harus sama dengan yang dibuat aplikasi (LayananNotifikasiFcm). */
    public const CHANNEL_ID = 'tugas_jimpitan';

    public function aktif(): bool
    {
        return $this->konfigurasi() !== null;
    }

    public function kirimKePerangkat(Perangkat $perangkat, string $judul, string $isi, array $data = []): bool
    {
        try {
            $konfig = $this->konfigurasi();
            if ($konfig === null) {
                Log::info('FCM dilewati: kredensial Firebase belum dikonfigurasi di server.');

                return false;
            }
            $token = $perangkat->fcm_token;
            if ($token === null || $token === '') {
                return false;
            }

            $akses = $this->tokenAkses($konfig);
            if ($akses === null) {
                return false;
            }

            $respons = Http::withToken($akses)
                ->acceptJson()
                ->post("https://fcm.googleapis.com/v1/projects/{$konfig['proyek_id']}/messages:send", [
                    'message' => [
                        'token' => $token,
                        'notification' => ['title' => $judul, 'body' => $isi],
                        'data' => array_map(static fn ($v) => (string) $v, $data),
                        'android' => [
                            'priority' => 'HIGH',
                            'notification' => ['channel_id' => self::CHANNEL_ID],
                        ],
                    ],
                ]);

            if ($respons->successful()) {
                return true;
            }

            // Token tidak terdaftar lagi (aplikasi dihapus / data dibersihkan): bersihkan
            // agar tidak dikirimi terus-menerus.
            if (str_contains((string) $respons->body(), 'UNREGISTERED')) {
                $perangkat->forceFill(['fcm_token' => null, 'fcm_token_at' => null])->saveQuietly();
            }
            Log::warning('FCM menolak pengiriman.', ['status' => $respons->status(), 'isi' => $respons->body()]);

            return false;
        } catch (Throwable $e) {
            Log::warning('FCM gagal dikirim: '.$e->getMessage());

            return false;
        }
    }

    /**
     * Konfigurasi FCM yang sah atau null bila belum dipasang / berkas tidak terbaca.
     *
     * @return array{proyek_id: string, email: string, kunci_privat: string}|null
     */
    private function konfigurasi(): ?array
    {
        $proyekId = (string) config('jimpitan.fcm.proyek_id');
        $lokasi = (string) config('jimpitan.fcm.kredensial');
        if ($proyekId === '' || $lokasi === '') {
            return null;
        }

        $path = str_starts_with($lokasi, '/') ? $lokasi : storage_path('app/'.$lokasi);
        if (! is_file($path)) {
            Log::warning("FCM dilewati: berkas kredensial tidak ditemukan di {$path}.");

            return null;
        }

        $json = json_decode((string) file_get_contents($path), true);
        if (! is_array($json) || empty($json['client_email']) || empty($json['private_key'])) {
            Log::warning('FCM dilewati: berkas kredensial Firebase tidak sah.');

            return null;
        }

        return [
            'proyek_id' => $proyekId,
            'email' => (string) $json['client_email'],
            'kunci_privat' => (string) $json['private_key'],
        ];
    }

    /**
     * Token akses OAuth2 dari JWT service account (RS256), di-cache ±50 menit.
     *
     * @param  array{proyek_id: string, email: string, kunci_privat: string}  $konfig
     */
    private function tokenAkses(array $konfig): ?string
    {
        $kunciCache = 'fcm:token-akses:'.md5($konfig['proyek_id'].$konfig['email']);

        return Cache::remember($kunciCache, 3000, function () use ($konfig) {
            $base64 = static fn (string $s): string => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
            $sekarang = time();
            $jwt =
                $base64((string) json_encode(['alg' => 'RS256', 'typ' => 'JWT'])).'.'.
                $base64((string) json_encode([
                    'iss' => $konfig['email'],
                    'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
                    'aud' => 'https://oauth2.googleapis.com/token',
                    'iat' => $sekarang,
                    'exp' => $sekarang + 3600,
                ]));
            $tandaTangan = '';
            if (! openssl_sign($jwt, $tandaTangan, $konfig['kunci_privat'], OPENSSL_ALGO_SHA256)) {
                Log::warning('FCM dilewati: kunci privat service account tidak dapat dipakai menandatangani JWT.');

                return null;
            }

            $respons = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                'assertion' => $jwt.'.'.$base64($tandaTangan),
            ]);
            $token = $respons->json('access_token');
            if (! $respons->successful() || ! is_string($token) || $token === '') {
                Log::warning('FCM dilewati: pertukaran token OAuth2 gagal.', ['status' => $respons->status()]);

                return null;
            }

            return $token;
        });
    }
}
