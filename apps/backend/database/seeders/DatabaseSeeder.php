<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seeder produksi: pengaturan default + Super Admin awal.
     * Data contoh untuk pengembangan: php artisan db:seed --class=DataContohSeeder
     */
    public function run(): void
    {
        $this->call([
            PengaturanSeeder::class,
            SuperAdminAwalSeeder::class,
        ]);
    }
}
