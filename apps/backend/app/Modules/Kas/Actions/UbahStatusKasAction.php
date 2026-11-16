<?php

namespace App\Modules\Kas\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Support\WaktuServer;
use App\Modules\Kas\Enums\StatusKas;
use App\Modules\Kas\Enums\SumberKas;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Kas\Models\KategoriKas;
use App\Modules\Pengguna\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Siklus transaksi kas (A-30, A-34, A-35):
 *  - verifikasi : draft → diverifikasi (final)
 *  - batalkan   : draft → dibatalkan
 *  - balik      : diverifikasi → buat transaksi pembalik (jenis berlawanan, nominal sama), keduanya tetap ada
 */
final class UbahStatusKasAction
{
    public function __construct(private readonly CatatKasAction $catatKas) {}

    public function verifikasi(KasTransaksi $kas, User $oleh): KasTransaksi
    {
        return DB::transaction(function () use ($kas, $oleh) {
            $kas = $this->kunci($kas);
            $this->pastikanDraft($kas);

            $kas->forceFill(['status' => StatusKas::Diverifikasi, 'diverifikasi_oleh' => $oleh->id, 'diverifikasi_at' => now()])->save();
            // A-34: Admin yang sama boleh memverifikasi transaksinya sendiri; dicatat di audit.
            AuditLogger::catat('kas.verifikasi', $kas, ['status' => 'draft'], [
                'status' => 'diverifikasi', 'verifikasi_sendiri' => $kas->dibuat_oleh === $oleh->id,
            ], $oleh);

            return $kas;
        });
    }

    public function batalkan(KasTransaksi $kas, string $alasan, User $oleh): KasTransaksi
    {
        return DB::transaction(function () use ($kas, $alasan, $oleh) {
            $kas = $this->kunci($kas);
            $this->pastikanDraft($kas);

            $kas->forceFill([
                'status' => StatusKas::Dibatalkan, 'dibatalkan_oleh' => $oleh->id, 'dibatalkan_at' => now(), 'alasan_batal' => $alasan,
            ])->save();
            AuditLogger::catat('kas.batal', $kas, ['status' => 'draft'], ['status' => 'dibatalkan', 'alasan' => $alasan], $oleh);

            return $kas;
        });
    }

    public function balik(KasTransaksi $kas, string $alasan, User $oleh): KasTransaksi
    {
        return DB::transaction(function () use ($kas, $alasan, $oleh) {
            $kas = $this->kunci($kas);

            if ($kas->status !== StatusKas::Diverifikasi) {
                throw new AturanBisnisException('KAS_BUKAN_TERVERIFIKASI', 'Hanya transaksi terverifikasi yang dapat dibalik. Draft cukup diubah atau dibatalkan.');
            }
            if ($kas->sumber === SumberKas::Pembalikan) {
                throw new AturanBisnisException('KAS_PEMBALIK', 'Transaksi pembalik tidak dapat dibalik lagi. Buat transaksi baru bila perlu.');
            }
            if (KasTransaksi::query()->where('membalik_transaksi_id', $kas->id)->exists()) {
                throw new AturanBisnisException('KAS_SUDAH_DIBALIK', "Transaksi {$kas->nomor} sudah pernah dibalik.");
            }

            $jenis = $kas->jenis->kebalikan();
            $kategori = KategoriKas::sistemByKode($jenis->value === 'masuk' ? KategoriKas::PEMBALIKAN_MASUK : KategoriKas::PEMBALIKAN_KELUAR);

            return ($this->catatKas)([
                'tanggal' => WaktuServer::hariIni()->toDateString(),
                'buku' => $kas->buku,
                'jenis' => $jenis,
                'kategori_id' => $kategori->id,
                'nominal' => $kas->nominal,
                'keterangan' => "Pembalikan {$kas->nomor}: {$alasan}",
                'membalik_transaksi_id' => $kas->id,
            ], SumberKas::Pembalikan, StatusKas::Diverifikasi, $oleh);
        });
    }

    private function kunci(KasTransaksi $kas): KasTransaksi
    {
        return KasTransaksi::query()->lockForUpdate()->findOrFail($kas->id);
    }

    private function pastikanDraft(KasTransaksi $kas): void
    {
        if ($kas->status !== StatusKas::Draft) {
            throw new AturanBisnisException('KAS_BUKAN_DRAFT', "Transaksi {$kas->nomor} berstatus {$kas->status->value}, bukan draft.");
        }
    }
}
