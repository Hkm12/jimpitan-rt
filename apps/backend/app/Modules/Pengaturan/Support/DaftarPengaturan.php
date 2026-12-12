<?php

namespace App\Modules\Pengaturan\Support;

use App\Modules\Pengaturan\Models\Pengaturan;

/**
 * Daftar putih kunci pengaturan yang boleh disimpan, beserta aturan validasi & nilai default.
 * Kunci yang tidak terdaftar di sini ditolak.
 */
final class DaftarPengaturan
{
    /**
     * @return array<string, array{aturan: array<int, mixed>, bawaan: mixed, keterangan: string}>
     */
    public static function definisi(): array
    {
        return [
            'rt.nama' => [
                'aturan' => ['required', 'string', 'max:100'],
                'bawaan' => 'RT 00 / RW 00',
                'keterangan' => 'Nama RT yang ditampilkan di aplikasi dan laporan.',
            ],
            'rt.alamat' => [
                'aturan' => ['present', 'nullable', 'string', 'max:255'],
                'bawaan' => '',
                'keterangan' => 'Alamat/wilayah RT.',
            ],
            'jimpitan.nominal_default' => [
                'aturan' => ['required', 'integer', 'min:0', 'max:10000000'],
                'bawaan' => 2000,
                'keterangan' => 'Nominal default (rupiah) yang diusulkan saat menambah rumah baru.',
            ],
            'jimpitan.target_bulanan' => [
                'aturan' => ['required', 'integer', 'min:0', 'max:10000000'],
                'bawaan' => 8000,
                'keterangan' => 'Target jimpitan per rumah per bulan (rupiah). Bagian rutin Rp2.000 dari tiap pembayaran masuk bulan berjalan; kelebihan di atas rutin menutup tunggakan bulan-bulan sebelumnya (tertua dulu), lalu bulan berjalan, dan sisanya menjadi kredit bulan berikutnya.',
            ],
            'denda.tidak_hadir' => [
                'aturan' => ['required', 'integer', 'min:0', 'max:1000000'],
                'bawaan' => 10000,
                'keterangan' => 'Denda (rupiah) untuk petugas yang tidak hadir pada jadwalnya. Isi 0 untuk menonaktifkan.',
            ],
            'denda.berlaku_mulai' => [
                'aturan' => ['present', 'nullable', 'date_format:Y-m-d'],
                'bawaan' => null,
                'keterangan' => 'Tanggal jadwal pertama yang dapat dikenai denda (denda tidak berlaku mundur).',
            ],
            'mobile.versi_minimum' => [
                'aturan' => ['required', 'string', 'regex:/^\d+\.\d+\.\d+$/'],
                'bawaan' => '1.0.0',
                'keterangan' => 'Versi minimum aplikasi Android yang boleh dipakai.',
            ],
        ];
    }

    public static function ada(string $kunci): bool
    {
        return array_key_exists($kunci, self::definisi());
    }

    public static function ambil(string $kunci): mixed
    {
        $tersimpan = Pengaturan::query()->find($kunci);

        return $tersimpan !== null ? $tersimpan->nilai : (self::definisi()[$kunci]['bawaan'] ?? null);
    }
}
