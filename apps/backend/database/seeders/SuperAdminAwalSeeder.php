<?php

namespace Database\Seeders;

use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Membuat Super Admin pertama dari variabel lingkungan JIMPITAN_ADMIN_*.
 * Password tidak pernah ditulis di kode. Admin wajib mengganti password saat login pertama.
 */
class SuperAdminAwalSeeder extends Seeder
{
    public function run(): void
    {
        if (User::query()->where('peran', Peran::SuperAdmin->value)->exists()) {
            $this->command?->info('Super Admin sudah ada, dilewati.');

            return;
        }

        $konfig = config('jimpitan.admin_awal');
        if (blank($konfig['password'])) {
            throw new RuntimeException('Isi JIMPITAN_ADMIN_PASSWORD di .env sebelum menjalankan seeder.');
        }

        User::create([
            'nama' => $konfig['nama'],
            'username' => $konfig['username'],
            'password' => $konfig['password'],
            'peran' => Peran::SuperAdmin,
            'aktif' => true,
            'wajib_ganti_password' => true,
        ]);

        $this->command?->info("Super Admin '{$konfig['username']}' dibuat. Wajib ganti password saat login pertama.");
    }
}
