<?php

namespace App\Modules\Notifikasi\Contracts;

use App\Modules\Pengguna\Models\Perangkat;

/**
 * Pengirim notifikasi push ke perangkat petugas.
 *
 * Implementasi TIDAK BOLEH melempar pengecualian: kegagalan pengiriman (termasuk Firebase
 * belum dikonfigurasi) hanya dicatat ke log agar tidak pernah menggagalkan transaksi
 * bisnis yang memicunya (pembuatan/pengubahan jadwal).
 */
interface PengirimPush
{
    /** Apakah pengiriman push dikonfigurasi & siap dipakai di server ini. */
    public function aktif(): bool;

    /**
     * Kirim satu notifikasi ke satu perangkat. Mengembalikan true bila diterima FCM.
     *
     * @param  array<string, string>  $data  muatan data (semua nilai string, gaya FCM)
     */
    public function kirimKePerangkat(Perangkat $perangkat, string $judul, string $isi, array $data = []): bool;
}
