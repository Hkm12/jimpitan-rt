<?php

namespace Database\Seeders;

use App\Modules\Pengaturan\Models\Pengaturan;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use Illuminate\Database\Seeder;

/** Mengisi pengaturan default yang belum ada (tidak menimpa nilai yang sudah diubah). */
class PengaturanSeeder extends Seeder
{
    public function run(): void
    {
        foreach (DaftarPengaturan::definisi() as $kunci => $def) {
            Pengaturan::query()->firstOrCreate(
                ['kunci' => $kunci],
                ['nilai' => $def['bawaan'], 'keterangan' => $def['keterangan']],
            );
        }
    }
}
