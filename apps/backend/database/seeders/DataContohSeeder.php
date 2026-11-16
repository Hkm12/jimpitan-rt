<?php

namespace Database\Seeders;

use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Database\Seeder;

/**
 * Data contoh untuk PENGEMBANGAN saja. Jangan dijalankan di produksi.
 * Akun contoh: petugas1 / petugas2 dengan password "petugas123".
 */
class DataContohSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->error('DataContohSeeder tidak boleh dijalankan di produksi.');

            return;
        }

        $zona = collect(['Blok A', 'Blok B', 'Gang Mawar'])
            ->map(fn (string $nama, int $i) => Zona::query()->firstOrCreate(['nama' => $nama], ['urutan' => $i + 1]));

        foreach ($zona as $z) {
            $huruf = $z->nama === 'Gang Mawar' ? 'M' : substr($z->nama, -1);
            for ($n = 1; $n <= 8; $n++) {
                Rumah::query()->firstOrCreate(
                    ['kode_rumah' => sprintf('%s-%02d', $huruf, $n)],
                    [
                        'zona_id' => $z->id,
                        'alamat' => "{$z->nama} No. {$n}",
                        'nomor_rumah' => (string) $n,
                        'nama_kepala_keluarga' => fake('id_ID')->name(),
                        'nominal_default' => [2000, 2000, 3000, 5000][$n % 4],
                        'status_hunian' => $n === 8 ? StatusHunian::Kosong : StatusHunian::Dihuni,
                    ],
                );
            }
        }

        foreach (['petugas1' => 'Budi Santoso', 'petugas2' => 'Siti Aminah'] as $username => $nama) {
            $user = User::query()->firstOrCreate(['username' => $username], [
                'nama' => $nama,
                'password' => 'petugas123',
                'peran' => Peran::Petugas,
                'wajib_ganti_password' => false,
            ]);
            Petugas::query()->firstOrCreate(['user_id' => $user->id], [
                'kode_petugas' => 'P00'.substr($username, -1),
            ]);
        }

        $this->command?->info('Data contoh dibuat: 3 zona, 24 rumah, 2 petugas.');
    }
}
