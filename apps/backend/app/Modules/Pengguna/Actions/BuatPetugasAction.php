<?php

namespace App\Modules\Pengguna\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/** Membuat akun user (peran petugas) + profil petugas sekaligus. */
final class BuatPetugasAction
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function __invoke(array $data, User $oleh): Petugas
    {
        return DB::transaction(function () use ($data, $oleh) {
            $user = User::create([
                'nama' => $data['nama'],
                'username' => $data['username'],
                'email' => $data['email'] ?? null,
                'password' => $data['password'],
                'peran' => Peran::Petugas,
                'aktif' => true,
                'wajib_ganti_password' => true,
            ]);

            $petugas = Petugas::create([
                'user_id' => $user->id,
                'kode_petugas' => $data['kode_petugas'] ?? $this->kodeBerikutnya(),
                'no_hp' => $data['no_hp'] ?? null,
                'rumah_id' => $data['rumah_id'] ?? null,
                'catatan' => $data['catatan'] ?? null,
            ]);

            AuditLogger::catat('petugas.buat', $petugas, null, $petugas->toArray() + ['username' => $user->username], $oleh);

            return $petugas->load('user');
        });
    }

    /** Kode otomatis P001, P002, ... (dikunci agar tidak bentrok). */
    private function kodeBerikutnya(): string
    {
        DB::statement('LOCK TABLE petugas IN SHARE ROW EXCLUSIVE MODE');

        $maks = (int) DB::table('petugas')
            ->whereRaw("kode_petugas ~ '^P[0-9]+$'")
            ->selectRaw('MAX(CAST(SUBSTRING(kode_petugas FROM 2) AS INTEGER)) AS maks')
            ->value('maks');

        return 'P'.str_pad((string) ($maks + 1), 3, '0', STR_PAD_LEFT);
    }
}
