<?php

namespace Database\Seeders;

use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Actions\BuatJadwalAction;
use App\Modules\Pengaturan\Models\Pengaturan;
use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Actions\BuatPeriodeAction;
use App\Modules\QrRumah\Actions\BuatQrRumahAction;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * Data segar skala "hampir real" (perintah Ilham, 2026-12-08 — rangkaian refresh final):
 * 25 petugas (kode P001–P025), 80 rumah bernama asli, 3 zona bernama
 * (Gang Wetan 27 rumah/9 petugas, Gang Tengah 27/8, Gang Kulon 26/8),
 * QR aktif untuk semua rumah, periode berjalan + jadwal malam Sabtu terdekat
 * untuk semua petugas di zonanya masing-masing. TANPA riwayat penarikan —
 * sistem mulai bersih.
 *
 * Dijalankan SETELAH migrate:fresh. Super Admin dibuat di sini (bukan
 * SuperAdminAwalSeeder) karena kata sandi sementaranya dibangkitkan saat
 * runtime dan diserahkan ke Ilham: wajib diisi lewat env SEED_ADMIN_PASSWORD.
 * Akun petugas: petugas1..petugas25 / "petugas123" (konvensi demo).
 */
class DataSegarSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(PengaturanSeeder::class);

        $sandiAdmin = (string) env('SEED_ADMIN_PASSWORD', '');
        if (blank($sandiAdmin)) {
            throw new RuntimeException('Isi SEED_ADMIN_PASSWORD untuk kata sandi sementara Super Admin.');
        }

        $admin = User::create([
            'nama' => 'Ilham',
            'username' => 'ilham',
            'password' => $sandiAdmin,
            'peran' => Peran::SuperAdmin,
            'aktif' => true,
            'wajib_ganti_password' => true,
        ]);

        // --- Zona + rumah -------------------------------------------------
        $zonaDef = [
            ['nama' => 'Gang Wetan', 'prefix' => 'GW', 'kk' => [
                'Slamet Riyadi', 'Bambang Sutrisno', 'Agus Salim', 'Joko Prasetyo', 'Dedi Supriadi',
                'Rudi Hartono', 'Andi Kurniawan', 'Budi Santoso', 'Eko Purnomo', 'Fajar Nugroho',
                'Hendra Wijaya', 'Irfan Hakim', 'Krisna Bayu', 'Lukman Hakim', 'Nanang Kosim',
                'Oki Setiawan', 'Purnomo Aji', 'Rahmat Hidayat', 'Sugeng Raharjo', 'Teguh Santoso',
                'Ujang Suherman', 'Wahyu Hidayat', 'Yusuf Hamdani', 'Zaenal Abidin', 'Anton Wijaya',
                'Bagus Prabowo', 'Candra Kirana',
            ]],
            ['nama' => 'Gang Tengah', 'prefix' => 'GT', 'kk' => [
                'Dodi Firmansyah', 'Edi Kurniawan', 'Hadi Saputra', 'Imam Syafii', 'Jajang Mulyana',
                'Koko Handoko', 'Lilik Suryanto', 'Maman Abdurahman', 'Nandang Kurnia', 'Oman Rohman',
                'Pipin Supriatna', 'Qomarudin', 'Rian Hidayat', 'Siti Aminah', 'Sri Wahyuni',
                'Dewi Lestari', 'Ani Susanti', 'Ratna Sari', 'Fitri Handayani', 'Wulan Sari',
                'Endang Susilowati', 'Tatang Sutisna', 'Usep Saepudin', 'Vicky Prasetyo', 'Wawan Gunawan',
                'Xaverius Lema', 'Yayan Sopian',
            ]],
            ['nama' => 'Gang Kulon', 'prefix' => 'GK', 'kk' => [
                'Asep Sunandar', 'Bambang Pamungkas', 'Cecep Supriadi', 'Dede Kurniawan', 'Eman Sulaeman',
                'Feri Irawan', 'Gunawan Wibisono', 'Herman Susanto', 'Iwan Setiawan', 'Joko Susilo',
                'Kusnadi', 'Lalan Sukmana', 'Mulyadi', 'Nana Suryana', 'Opik Hidayat',
                'Parmin', 'Rohmanudin', 'Samsul Arifin', 'Tedi Kurniawan', 'Udin Saefudin',
                'Wagiman', 'Yanto Supriyo', 'Zainal Muttaqin', 'Ahmad Fauzi', 'Bahrudin',
                'Cholid Mahmud',
            ]],
        ];

        $zonaModel = [];
        foreach ($zonaDef as $i => $def) {
            $zona = Zona::create(['nama' => $def['nama'], 'urutan' => $i + 1]);
            $zonaModel[$def['nama']] = $zona;

            foreach ($def['kk'] as $n => $namaKk) {
                $nomor = $n + 1;
                Rumah::create([
                    'kode_rumah' => sprintf('%s-%02d', $def['prefix'], $nomor),
                    'zona_id' => $zona->id,
                    'alamat' => "{$def['nama']} No. {$nomor}",
                    'nomor_rumah' => (string) $nomor,
                    'nama_kepala_keluarga' => $namaKk,
                    'nominal_default' => 2000,
                    'status_hunian' => StatusHunian::Dihuni,
                ]);
            }
        }

        Rumah::query()->get()->each(fn (Rumah $r) => app(BuatQrRumahAction::class)($r, $admin));

        // --- Petugas --------------------------------------------------------
        // Urutan nama = nomor petugas. Wetan: 1–9, Tengah: 10–17, Kulon: 18–25.
        $namaPetugas = [
            'Hakim', 'Rizky Pratama', 'Fikri Ramadhan', 'Dimas Aditya', 'Raka Pradana',
            'Galih Permana', 'Ilham Akbar', 'Rizal Fahmi', 'Satria Wibowo',
            'Yoga Saputra', 'Arif Budiman', 'Bayu Setiawan', 'Cahyo Nugroho', 'Dani Ramdani',
            'Erlangga Putra', 'Fauzi Rahman', 'Gilang Ramadhan',
            'Hafiz Maulana', 'Indra Gunawan', 'Jafar Shodiq', 'Kevin Anggara', 'Lutfi Hakim',
            'Mahesa Putra', 'Naufal Rizki', 'Oza Febrian',
        ];
        $zonaPetugas = fn (int $nomor): Zona => match (true) {
            $nomor <= 9 => $zonaModel['Gang Wetan'],
            $nomor <= 17 => $zonaModel['Gang Tengah'],
            default => $zonaModel['Gang Kulon'],
        };

        $petugasModel = [];
        foreach ($namaPetugas as $i => $nama) {
            $nomor = $i + 1;
            $user = User::create([
                'nama' => $nama,
                'username' => "petugas{$nomor}",
                'password' => 'petugas123',
                'peran' => Peran::Petugas,
                'aktif' => true,
                'wajib_ganti_password' => false,
            ]);
            $petugasModel[$nomor] = Petugas::create([
                'user_id' => $user->id,
                'kode_petugas' => sprintf('P%03d', $nomor),
                'no_hp' => '08'.str_pad((string) (120000000 + $nomor), 10, '0', STR_PAD_LEFT),
            ]);
        }

        // --- Periode + jadwal Sabtu terdekat --------------------------------
        $hariIni = WaktuServer::hariIni();
        $sabtu = $hariIni->isSaturday() ? $hariIni : $hariIni->next(CarbonImmutable::SATURDAY);
        ['periode' => $periode] = app(BuatPeriodeAction::class)($sabtu);

        $buatJadwal = app(BuatJadwalAction::class);
        foreach ($petugasModel as $nomor => $petugas) {
            $buatJadwal([
                'periode_id' => $periode->id,
                'petugas_id' => $petugas->id,
                'tanggal_tugas' => $sabtu->toDateString(),
                'jam_mulai' => '19:30',
                'jam_selesai' => '22:00',
                'zona_id' => $zonaPetugas($nomor)->id,
            ], $admin);
        }

        $this->command?->info(sprintf(
            'Data segar selesai: %d zona, %d rumah, %d petugas, periode %s, jadwal %s (%d tugas). Target bulanan: %s.',
            Zona::query()->count(),
            Rumah::query()->count(),
            Petugas::query()->count(),
            $periode->kode,
            $sabtu->toDateString(),
            $periode->tugas()->count(),
            Pengaturan::query()->find('jimpitan.target_bulanan')?->nilai ?? 'bawaan',
        ));
    }
}
