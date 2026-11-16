<?php

namespace App\Modules\Pengguna\Actions;

use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Mencabut semua token, perangkat, dan sesi web milik pengguna.
 * Dipakai saat akun dinonaktifkan, dihapus, atau password di-reset Admin.
 */
final class CabutSemuaAksesAction
{
    public function __invoke(User $user, User $oleh): void
    {
        Perangkat::query()->where('user_id', $user->id)->aktif()->get()
            ->each(fn (Perangkat $p) => $p->cabut($oleh));

        $user->tokens()->delete();
        DB::table('sessions')->where('user_id', $user->id)->delete();
    }
}
