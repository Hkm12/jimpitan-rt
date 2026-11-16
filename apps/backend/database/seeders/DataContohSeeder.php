<?php

namespace Database\Seeders;

use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Actions\BuatJadwalAction;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Actions\BuatPeriodeAction;
use App\Modules\QrRumah\Actions\BuatQrRumahAction;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Database\Seeder;

/**
 * Data contoh untuk PENGEMBANGAN saja. Jangan dijalankan di produksi.
 * Akun contoh: petugas1 / petugas2 dengan password "petugas123".
 * Jalankan setelah DatabaseSeeder (butuh Super Admin untuk membuat QR & jadwal).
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

        // Periode berjalan, QR untuk semua rumah, dan jadwal hari ini untuk kedua petugas.
        $admin = User::query()->where('peran', Peran::SuperAdmin->value)->first();
        if ($admin !== null) {
            ['periode' => $periode] = app(BuatPeriodeAction::class)(WaktuServer::hariIni());

            Rumah::query()->whereDoesntHave('qrAktif')->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
                ->get()->each(fn (Rumah $r) => app(BuatQrRumahAction::class)($r, $admin));

            Petugas::query()->whereIn('kode_petugas', ['P001', 'P002'])->get()->each(function (Petugas $p) use ($periode, $admin) {
                $sudahAda = JadwalPetugas::query()->where('petugas_id', $p->id)
                    ->whereDate('tanggal_tugas', WaktuServer::hariIni()->toDateString())->exists();
                if (! $sudahAda) {
                    app(BuatJadwalAction::class)([
                        'periode_id' => $periode->id,
                        'petugas_id' => $p->id,
                        'tanggal_tugas' => WaktuServer::hariIni()->toDateString(),
                        'jam_mulai' => '21:00',
                        'jam_selesai' => '23:00',
                    ], $admin);
                }
            });
        }

        $this->command?->info('Data contoh dibuat: 3 zona, 24 rumah + QR, 2 petugas, periode & jadwal hari ini.');
    }
}
