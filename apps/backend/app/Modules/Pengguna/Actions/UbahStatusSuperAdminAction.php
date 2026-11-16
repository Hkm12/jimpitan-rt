<?php

namespace App\Modules\Pengguna\Actions;

use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\User;

/**
 * Penjaga aturan WA-05: Admin tidak boleh menonaktifkan/menghapus dirinya sendiri dan
 * minimal harus tersisa satu Super Admin aktif (R-29). Panggil di dalam transaksi.
 */
final class UbahStatusSuperAdminAction
{
    public function pastikanBoleh(User $target, User $oleh): void
    {
        if ($target->is($oleh)) {
            throw new AturanBisnisException('TIDAK_BOLEH_DIRI_SENDIRI', 'Anda tidak dapat menonaktifkan atau menghapus akun Anda sendiri.');
        }

        $adminAktifLain = User::query()
            ->where('peran', Peran::SuperAdmin->value)
            ->where('aktif', true)
            ->whereKeyNot($target->id)
            ->lockForUpdate()
            ->pluck('id')   // PostgreSQL tidak mengizinkan FOR UPDATE bersama COUNT
            ->count();

        if ($adminAktifLain === 0) {
            throw new AturanBisnisException('SUPER_ADMIN_TERAKHIR', 'Minimal harus ada satu Super Admin aktif.');
        }
    }
}
