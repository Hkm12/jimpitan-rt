<?php

namespace App\Modules\Auth\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Ganti password oleh pemilik akun. Sesi/token LAIN milik user dicabut,
 * sesi yang sedang dipakai tetap berlaku.
 */
final class GantiPasswordAction
{
    public function __invoke(User $user, string $passwordLama, string $passwordBaru, ?int $kecualiTokenId, ?string $kecualiSessionId): void
    {
        if (! Hash::check($passwordLama, $user->password)) {
            throw new AturanBisnisException(
                'VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                ['password_lama' => ['Password lama tidak sesuai.']],
            );
        }

        DB::transaction(function () use ($user, $passwordBaru, $kecualiTokenId, $kecualiSessionId) {
            $user->forceFill(['password' => $passwordBaru, 'wajib_ganti_password' => false])->save();

            Perangkat::query()->where('user_id', $user->id)->aktif()
                ->when($kecualiTokenId !== null, fn ($q) => $q->where(fn ($q) => $q->whereNull('token_id')->orWhere('token_id', '!=', $kecualiTokenId)))
                ->get()
                ->each(fn (Perangkat $p) => $p->cabut($user));

            $user->tokens()->when($kecualiTokenId !== null, fn ($q) => $q->whereKeyNot($kecualiTokenId))->delete();

            DB::table('sessions')->where('user_id', $user->id)
                ->when($kecualiSessionId !== null, fn ($q) => $q->where('id', '!=', $kecualiSessionId))
                ->delete();

            AuditLogger::catat('auth.ganti_password', $user, null, null, $user);
        });
    }
}
