<?php

namespace Database\Seeders;

use App\Core\Support\WaktuServer;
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
 * Data dummy untuk uji beban / percobaan (permintaan Ilham, 2026-12-05):
 * 20 petugas, 30 rumah, 3 zona x 10 rumah, QR aktif untuk semua rumah,
 * dan periode berjalan. Akun petugas: petugas1..petugas20 / "petugas123".
 * Idempoten: aman dijalankan ulang (firstOrCreate).
 */
class DataDummySeeder extends Seeder
{
    public function run(): void
    {
        $namaKk = [
            'Slamet Riyadi', 'Bambang Sutrisno', 'Agus Salim', 'Joko Prasetyo', 'Dedi Supriadi',
            'Rudi Hartono', 'Andi Kurniawan', 'Budi Santoso', 'Eko Purnomo', 'Fajar Nugroho',
            'Hendra Wijaya', 'Irfan Hakim', 'Krisna Bayu', 'Lukman Nulhakim', 'Made Wirawan',
            'Nanang Kosim', 'Oki Setiawan', 'Purnomo Aji', 'Rahmat Hidayat', 'Sugeng Raharjo',
            'Teguh Santoso', 'Ujang Suherman', 'Wahyu Hidayat', 'Yusuf Hamdani', 'Zaenal Abidin',
            'Anton Wijaya', 'Bagus Prabowo', 'Candra Kirana', 'Dodi Firmansyah', 'Edi Kurnia',
        ];

        $indeksKk = 0;
        for ($z = 1; $z <= 3; $z++) {
            $zona = Zona::query()->firstOrCreate(['nama' => "Zona {$z}"], ['urutan' => $z]);

            for ($n = 1; $n <= 10; $n++) {
                Rumah::query()->firstOrCreate(
                    ['kode_rumah' => sprintf('Z%d-%02d', $z, $n)],
                    [
                        'zona_id' => $zona->id,
                        'alamat' => "Zona {$z} No. {$n}",
                        'nomor_rumah' => (string) $n,
                        'nama_kepala_keluarga' => $namaKk[$indeksKk++],
                        'nominal_default' => 2000,
                        'status_hunian' => StatusHunian::Dihuni,
                    ],
                );
            }
        }

        $namaPetugas = [
            'Hakim', 'Rizky Pratama', 'Fikri Ramadhan', 'Dimas Aditya', 'Raka Pradana',
            'Galih Permana', 'Ilham Akbar', 'Rizal Fahmi', 'Satria Wibowo', 'Yoga Saputra',
            'Arif Budiman', 'Bayu Setiawan', 'Cahyo Nugroho', 'Dani Ramdani', 'Erlangga Putra',
            'Fauzi Rahman', 'Gilang Ramadhan', 'Hafiz Maulana', 'Indra Gunawan', 'Jafar Shodiq',
        ];

        foreach ($namaPetugas as $i => $nama) {
            $nomor = $i + 1;
            $user = User::query()->firstOrCreate(['username' => "petugas{$nomor}"], [
                'nama' => $nama,
                'password' => 'petugas123',
                'peran' => Peran::Petugas,
                'wajib_ganti_password' => false,
            ]);
            Petugas::query()->firstOrCreate(['user_id' => $user->id], [
                'kode_petugas' => sprintf('P%03d', $nomor),
                'no_hp' => '08'.str_pad((string) (120000000 + $nomor), 10, '0', STR_PAD_LEFT),
            ]);
        }

        $admin = User::query()->where('peran', Peran::SuperAdmin->value)->first();
        if ($admin !== null) {
            app(BuatPeriodeAction::class)(WaktuServer::hariIni());

            Rumah::query()->whereDoesntHave('qrAktif')
                ->get()->each(fn (Rumah $r) => app(BuatQrRumahAction::class)($r, $admin));
        }

        $this->command?->info(sprintf(
            'Data dummy selesai: %d zona, %d rumah, %d petugas.',
            Zona::query()->count(),
            Rumah::query()->count(),
            Petugas::query()->count(),
        ));
    }
}
