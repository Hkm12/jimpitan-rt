<?php

namespace App\Modules\Verifikasi\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jadwal\Support\RekapTugas;
use App\Modules\Kas\Actions\CatatKasAction;
use App\Modules\Kas\Enums\JenisKas;
use App\Modules\Kas\Enums\StatusKas;
use App\Modules\Kas\Enums\SumberKas;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Kas\Models\KategoriKas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Verifikasi\Enums\KeputusanVerifikasi;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Illuminate\Support\Facades\DB;

/**
 * Verifikasi hasil tugas petugas (K-14, WA-10).
 *
 * - Disetujui: kas masuk kategori Jimpitan sebesar uang yang BENAR-BENAR diterima Admin dibuat
 *   langsung terverifikasi (A-32, A-33). Selisih terhadap total tercatat wajib dijelaskan.
 * - Ditolak: tugas kembali ke petugas untuk direvisi lalu diserahkan ulang (A-31).
 */
final class VerifikasiTugasAction
{
    public function __construct(private readonly CatatKasAction $catatKas) {}

    /**
     * @return array{verifikasi: VerifikasiTugas, kas: KasTransaksi|null, tugas: TugasPetugas}
     */
    public function __invoke(TugasPetugas $tugas, KeputusanVerifikasi $keputusan, ?int $uangDiterima, ?string $catatan, User $oleh): array
    {
        return DB::transaction(function () use ($tugas, $keputusan, $uangDiterima, $catatan, $oleh) {
            $tugas = TugasPetugas::query()->with(['periode', 'jadwal', 'petugas.user'])->lockForUpdate()->findOrFail($tugas->id);

            if ($tugas->status !== StatusTugas::Diserahkan) {
                throw new AturanBisnisException('TUGAS_BELUM_DISERAHKAN', "Tugas berstatus {$tugas->status->value}; hanya tugas yang diserahkan yang dapat diverifikasi.");
            }

            // Hitung ulang dari data terkini (Admin mungkin sudah membatalkan pencatatan tertentu).
            $rekap = RekapTugas::hitung($tugas);
            $catatan = blank($catatan) ? null : trim($catatan);

            if ($keputusan === KeputusanVerifikasi::Disetujui) {
                if ($rekap['jumlah_konflik'] > 0) {
                    throw new AturanBisnisException('MASIH_ADA_KONFLIK', 'Selesaikan pencatatan konflik pada tugas ini sebelum menyetujui.',
                        detail: ['jumlah_konflik' => $rekap['jumlah_konflik']]);
                }
                if ($uangDiterima === null) {
                    throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                        ['uang_diterima_admin' => ['Uang yang diterima wajib diisi saat menyetujui.']]);
                }
                if ($uangDiterima !== $rekap['total_diterima'] && $catatan === null) {
                    throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                        ['catatan' => ['Catatan wajib diisi karena uang diterima berbeda dari total tercatat.']]);
                }
            } elseif ($catatan === null) {
                throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                    ['catatan' => ['Alasan penolakan wajib diisi.']]);
            }

            $verifikasi = VerifikasiTugas::create([
                'tugas_id' => $tugas->id,
                'admin_id' => $oleh->id,
                'keputusan' => $keputusan,
                'total_tercatat' => $rekap['total_diterima'],
                'uang_diserahkan' => (int) $tugas->uang_diserahkan,
                'uang_diterima_admin' => $keputusan === KeputusanVerifikasi::Disetujui ? $uangDiterima : null,
                'catatan' => $catatan,
            ])->refresh();

            $kas = null;
            if ($keputusan === KeputusanVerifikasi::Disetujui && $uangDiterima > 0) {
                $kas = ($this->catatKas)([
                    'tanggal' => WaktuServer::hariIni()->toDateString(),
                    'jenis' => JenisKas::Masuk,
                    'kategori_id' => KategoriKas::sistemByKode(KategoriKas::JIMPITAN)->id,
                    'nominal' => $uangDiterima,
                    'keterangan' => sprintf('Jimpitan %s — %s (%s), tugas %s',
                        $tugas->periode->kode, $tugas->petugas->user->nama, $tugas->petugas->kode_petugas,
                        $tugas->jadwal->tanggal_tugas->toDateString()),
                    'tugas_id' => $tugas->id,
                ], SumberKas::Jimpitan, StatusKas::Diverifikasi, $oleh);
            }

            $statusLama = $tugas->status->value;
            $tugas->forceFill([
                'status' => $keputusan === KeputusanVerifikasi::Disetujui ? StatusTugas::Diverifikasi : StatusTugas::Ditolak,
            ])->save();

            AuditLogger::catat('tugas.verifikasi', $tugas, ['status' => $statusLama], [
                'keputusan' => $keputusan->value,
                'total_tercatat' => $rekap['total_diterima'],
                'uang_diterima_admin' => $uangDiterima,
                'kas_nomor' => $kas?->nomor,
            ], $oleh);

            return ['verifikasi' => $verifikasi, 'kas' => $kas, 'tugas' => $tugas];
        });
    }
}
