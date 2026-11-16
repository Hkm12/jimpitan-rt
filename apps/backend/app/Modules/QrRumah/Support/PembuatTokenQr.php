<?php

namespace App\Modules\QrRumah\Support;

/**
 * Token QR acak dari CSPRNG (A-50): 32 byte → base64url tanpa padding (43 karakter).
 */
final class PembuatTokenQr
{
    public static function buat(): string
    {
        $byte = random_bytes((int) config('jimpitan.qr.panjang_byte'));

        return rtrim(strtr(base64_encode($byte), '+/', '-_'), '=');
    }
}
