<?php

namespace App\Modules\Pengguna\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/** Admin me-reset password pengguna lain; pengguna wajib ganti password saat login berikutnya (A-60). */
final class ResetPasswordAction
{
    public function __construct(private readonly CabutSemuaAksesAction $cabutAkses) {}

    public function __invoke(User $user, string $passwordBaru, User $oleh): void
    {
        DB::transaction(function () use ($user, $passwordBaru, $oleh) {
            $user->forceFill(['password' => $passwordBaru, 'wajib_ganti_password' => true])->save();
            ($this->cabutAkses)($user, $oleh);
            AuditLogger::catat('pengguna.reset_password', $user, null, null, $oleh);
        });
    }
}
