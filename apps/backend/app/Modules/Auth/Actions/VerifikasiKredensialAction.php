<?php

namespace App\Modules\Auth\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\Hash;

/**
 * Memeriksa username/password, peran, dan status aktif. Dipakai login Web Admin & Android.
 */
final class VerifikasiKredensialAction
{
    private static ?string $hashPengganti = null;

    private static function hashPengganti(): string
    {
        return self::$hashPengganti ??= Hash::make('jimpitan-akun-tidak-ada');
    }

    public function __invoke(string $username, string $password, Peran $peranDiizinkan, string $kanal): User
    {
        $user = User::query()->where('username', $username)->first();

        // Hash tetap dihitung walau user tidak ada, agar waktu respons tidak membocorkan keberadaan akun.
        $cocok = Hash::check($password, $user?->password ?? self::hashPengganti());

        if ($user === null || ! $cocok) {
            AuditLogger::catat('auth.login_gagal', 'users', null, ['username' => $username, 'kanal' => $kanal], entitasId: $user?->id);

            throw new AturanBisnisException('LOGIN_GAGAL', 'Username atau password salah.', 401);
        }

        if ($user->peran !== $peranDiizinkan) {
            AuditLogger::catat('auth.login_ditolak_peran', $user, null, ['kanal' => $kanal], $user);

            $pesan = $peranDiizinkan === Peran::SuperAdmin
                ? 'Akun petugas hanya dapat login melalui aplikasi Android.'
                : 'Akun Super Admin hanya dapat login melalui Web Admin.';

            throw new AturanBisnisException('PERAN_TIDAK_SESUAI', $pesan, 403);
        }

        if (! $user->aktif) {
            throw new AturanBisnisException('AKUN_NONAKTIF', 'Akun Anda sudah dinonaktifkan. Hubungi pengurus RT.', 403);
        }

        return $user;
    }
}
