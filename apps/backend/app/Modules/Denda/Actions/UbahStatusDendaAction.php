<?php

namespace App\Modules\Denda\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Modules\Denda\Enums\StatusDenda;
use App\Modules\Denda\Models\DendaPetugas;
use App\Modules\Kas\Actions\CatatKasAction;
use App\Modules\Kas\Enums\BukuKas;
use App\Modules\Kas\Enums\JenisKas;
use App\Modules\Kas\Enums\StatusKas;
use App\Modules\Kas\Enums\SumberKas;
use App\Modules\Kas\Models\KategoriKas;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Pembayaran denda (→ kas masuk "Denda petugas" di buku Kas Denda, terverifikasi) atau pembebasan (alasan wajib), K-37.
 */
final class UbahStatusDendaAction
{
    public function __construct(private readonly CatatKasAction $catatKas) {}

    public function bayar(DendaPetugas $denda, string $tanggal, User $oleh): DendaPetugas
    {
        return DB::transaction(function () use ($denda, $tanggal, $oleh) {
            $denda = $this->kunciBelumDibayar($denda);

            $kas = ($this->catatKas)([
                'tanggal' => $tanggal,
                'buku' => BukuKas::Denda,   // K-38: uang denda dicatat terpisah dari kas RT
                'jenis' => JenisKas::Masuk,
                'kategori_id' => KategoriKas::sistemByKode(KategoriKas::DENDA)->id,
                'nominal' => $denda->nominal,
                'keterangan' => sprintf('Denda tidak hadir — %s (%s), jadwal %s',
                    $denda->petugas->user->nama, $denda->petugas->kode_petugas, $denda->tanggal_tugas->toDateString()),
            ], SumberKas::Denda, StatusKas::Diverifikasi, $oleh);

            $denda->forceFill([
                'status' => StatusDenda::Lunas, 'kas_id' => $kas->id, 'dibayar_at' => now(), 'dibayar_dicatat_oleh' => $oleh->id,
            ])->save();
            AuditLogger::catat('denda.bayar', $denda, ['status' => 'belum_dibayar'], ['status' => 'lunas', 'kas_nomor' => $kas->nomor], $oleh);

            return $denda;
        });
    }

    public function bebaskan(DendaPetugas $denda, string $alasan, User $oleh): DendaPetugas
    {
        return DB::transaction(function () use ($denda, $alasan, $oleh) {
            $denda = $this->kunciBelumDibayar($denda);

            $denda->forceFill([
                'status' => StatusDenda::Dibebaskan, 'dibebaskan_at' => now(), 'dibebaskan_oleh' => $oleh->id, 'alasan_bebas' => $alasan,
            ])->save();
            AuditLogger::catat('denda.bebaskan', $denda, ['status' => 'belum_dibayar'], ['status' => 'dibebaskan', 'alasan' => $alasan], $oleh);

            return $denda;
        });
    }

    private function kunciBelumDibayar(DendaPetugas $denda): DendaPetugas
    {
        $denda = DendaPetugas::query()->with('petugas.user')->lockForUpdate()->findOrFail($denda->id);
        if ($denda->status !== StatusDenda::BelumDibayar) {
            throw new AturanBisnisException('DENDA_SUDAH_DIPROSES', "Denda ini sudah berstatus {$denda->status->value}.");
        }

        return $denda;
    }
}
