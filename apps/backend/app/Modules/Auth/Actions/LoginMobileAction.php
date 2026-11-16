<?php

namespace App\Modules\Auth\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\NewAccessToken;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * Menerbitkan token Android untuk satu perangkat (A-61, A-63).
 * Jika ada perangkat lain yang masih aktif, login ditolak kecuali "paksa" = true,
 * dan perangkat lama dicabut.
 */
final class LoginMobileAction
{
    /**
     * @param  array{device_id: string, nama_perangkat?: string|null, versi_aplikasi?: string|null}  $dataPerangkat
     * @return array{token: NewAccessToken, perangkat: Perangkat}
     */
    public function __invoke(User $user, array $dataPerangkat, bool $paksa): array
    {
        return DB::transaction(function () use ($user, $dataPerangkat, $paksa) {
            User::query()->whereKey($user->id)->lockForUpdate()->first();

            $perangkatLain = Perangkat::query()
                ->where('user_id', $user->id)
                ->where('device_id', '!=', $dataPerangkat['device_id'])
                ->aktif()
                ->whereNotNull('token_id')
                ->get();

            if ($perangkatLain->isNotEmpty() && ! $paksa) {
                throw new AturanBisnisException(
                    'PERANGKAT_LAIN_AKTIF',
                    'Akun ini masih aktif di perangkat lain. Lanjutkan login untuk mengeluarkan perangkat tersebut.',
                    409,
                    ['perangkat' => $perangkatLain->map(fn (Perangkat $p) => [
                        'nama_perangkat' => $p->nama_perangkat,
                        'terakhir_dilihat_at' => $p->terakhir_dilihat_at?->toIso8601String(),
                    ])->all()],
                );
            }

            foreach ($perangkatLain as $lama) {
                $lama->cabut($user);
                AuditLogger::catat('perangkat.dicabut_login_baru', $lama, null, ['device_id' => $lama->device_id], $user);
            }

            $perangkat = Perangkat::query()->firstOrNew([
                'user_id' => $user->id,
                'device_id' => $dataPerangkat['device_id'],
            ]);

            if ($perangkat->token_id !== null) {
                PersonalAccessToken::query()->whereKey($perangkat->token_id)->delete();
            }

            $token = $user->createToken(
                'android:'.$dataPerangkat['device_id'],
                ['petugas'],
                now()->addDays(config('jimpitan.token_mobile_hari')),
            );

            $perangkat->fill([
                'nama_perangkat' => $dataPerangkat['nama_perangkat'] ?? $perangkat->nama_perangkat,
                'versi_aplikasi' => $dataPerangkat['versi_aplikasi'] ?? $perangkat->versi_aplikasi,
                'token_id' => $token->accessToken->getKey(),
                'terakhir_dilihat_at' => now(),
                'dicabut_at' => null,
                'dicabut_oleh' => null,
            ])->save();

            $user->forceFill(['login_terakhir_at' => now()])->save();
            AuditLogger::catat('auth.login', $user, null, ['kanal' => 'android', 'perangkat_id' => $perangkat->id], $user);

            return ['token' => $token, 'perangkat' => $perangkat];
        });
    }
}
