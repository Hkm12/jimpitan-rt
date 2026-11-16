<?php

namespace App\Modules\Kas\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Kas\Enums\BukuKas;
use App\Modules\Kas\Enums\JenisKas;
use App\Modules\Kas\Enums\StatusKas;
use App\Modules\Kas\Enums\SumberKas;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Kas\Support\PenomoranKas;
use App\Modules\Pengguna\Models\User;

/**
 * Membuat transaksi kas (manual draft, jimpitan terverifikasi, atau pembalik terverifikasi).
 * Harus dipanggil di dalam transaksi database.
 */
final class CatatKasAction
{
    /**
     * @param  array{tanggal: string, jenis: JenisKas, buku?: BukuKas, kategori_id: string, nominal: int, keterangan: string, tugas_id?: string|null, membalik_transaksi_id?: string|null, lampiran_path?: string|null}  $data
     */
    public function __invoke(array $data, SumberKas $sumber, StatusKas $status, User $oleh): KasTransaksi
    {
        $buku = $data['buku'] ?? BukuKas::KasRt;
        $kas = KasTransaksi::create(['buku' => $buku] + $data + [
            'nomor' => PenomoranKas::berikutnya($data['jenis'], $data['tanggal'], $buku),
            'sumber' => $sumber,
            'status' => $status,
            'dibuat_oleh' => $oleh->id,
            'diverifikasi_oleh' => $status === StatusKas::Diverifikasi ? $oleh->id : null,
            'diverifikasi_at' => $status === StatusKas::Diverifikasi ? now() : null,
        ]);

        AuditLogger::catat('kas.buat', $kas, null, $kas->only(['nomor', 'buku', 'tanggal', 'jenis', 'nominal', 'sumber', 'status', 'keterangan']), $oleh);

        return $kas;
    }
}
