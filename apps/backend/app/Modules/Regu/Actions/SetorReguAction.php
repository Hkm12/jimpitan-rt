<?php

namespace App\Modules\Regu\Actions;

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
use App\Modules\Kas\Models\KategoriKas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Regu\Models\SetoranRegu;
use App\Modules\Regu\Support\PenentuRegu;
use App\Modules\Rumah\Models\Zona;
use App\Modules\Verifikasi\Enums\KeputusanVerifikasi;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Illuminate\Support\Facades\DB;

/**
 * Setoran gabungan regu ke bendahara (K-35): beberapa tugas yang sudah diserahkan dalam SATU regu
 * disetujui sekaligus dengan SATU total uang yang dihitung bendahara → SATU kas masuk.
 * Rincian per petugas tetap tersimpan (verifikasi per tugas menaut ke setoran).
 */
final class SetorReguAction
{
    public function __construct(private readonly CatatKasAction $catatKas) {}

    /**
     * @param  array<int, string>  $tugasIds
     */
    public function __invoke(PeriodeJimpitan $periode, string $tanggal, ?Zona $zona, array $tugasIds, int $uangDiterima, ?string $catatan, User $oleh): SetoranRegu
    {
        return DB::transaction(function () use ($periode, $tanggal, $zona, $tugasIds, $uangDiterima, $catatan, $oleh) {
            $anggota = PenentuRegu::anggota($periode->id, $tanggal, $zona?->id)->keyBy('id');
            $tugas = TugasPetugas::query()->with(['petugas.user', 'jadwal'])->whereIn('id', $tugasIds)->lockForUpdate()->get();
            $catatan = blank($catatan) ? null : trim($catatan);

            $bukanAnggota = collect($tugasIds)->reject(fn ($id) => $anggota->has($id))->values();
            if ($bukanAnggota->isNotEmpty() || $tugas->count() !== count($tugasIds)) {
                throw new AturanBisnisException('TUGAS_BUKAN_ANGGOTA_REGU', 'Ada tugas yang bukan anggota regu ini.', 422,
                    ['tugas_ids' => $bukanAnggota->all()]);
            }

            $belumSerah = $tugas->filter(fn (TugasPetugas $t) => $t->status !== StatusTugas::Diserahkan);
            if ($belumSerah->isNotEmpty()) {
                throw new AturanBisnisException('TUGAS_BELUM_DISERAHKAN',
                    'Tugas berikut belum diserahkan atau sudah diverifikasi: '.$belumSerah->map(fn ($t) => $t->petugas->user->nama)->join(', ').'.',
                    detail: ['tugas_ids' => $belumSerah->pluck('id')->values()->all()]);
            }

            $rekap = $tugas->mapWithKeys(fn (TugasPetugas $t) => [$t->id => RekapTugas::hitung($t)]);
            $berkonflik = $tugas->filter(fn (TugasPetugas $t) => $rekap[$t->id]['jumlah_konflik'] > 0);
            if ($berkonflik->isNotEmpty()) {
                throw new AturanBisnisException('MASIH_ADA_KONFLIK',
                    'Selesaikan pencatatan konflik milik: '.$berkonflik->map(fn ($t) => $t->petugas->user->nama)->join(', ').'.',
                    detail: ['tugas_ids' => $berkonflik->pluck('id')->values()->all()]);
            }

            $total = (int) $rekap->sum('total_diterima');
            if ($uangDiterima !== $total && $catatan === null) {
                throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422,
                    ['catatan' => ['Catatan wajib diisi karena uang dihitung berbeda dari total tercatat regu.']]);
            }

            $setoran = SetoranRegu::create([
                'periode_id' => $periode->id,
                'tanggal_tugas' => $tanggal,
                'zona_id' => $zona?->id,
                'admin_id' => $oleh->id,
                'jumlah_tugas' => $tugas->count(),
                'total_tercatat' => $total,
                'uang_diterima_admin' => $uangDiterima,
                'catatan' => $catatan,
            ])->refresh();

            foreach ($tugas as $t) {
                VerifikasiTugas::create([
                    'tugas_id' => $t->id,
                    'admin_id' => $oleh->id,
                    'keputusan' => KeputusanVerifikasi::Disetujui,
                    'total_tercatat' => $rekap[$t->id]['total_diterima'],
                    'uang_diserahkan' => (int) $t->uang_diserahkan,
                    'uang_diterima_admin' => null,
                    'setoran_id' => $setoran->id,
                    'catatan' => 'Disetujui dalam setoran gabungan regu',
                ]);
                $t->forceFill(['status' => StatusTugas::Diverifikasi])->save();
            }

            if ($uangDiterima > 0) {
                ($this->catatKas)([
                    'tanggal' => WaktuServer::hariIni()->toDateString(),
                    'jenis' => JenisKas::Masuk,
                    'kategori_id' => KategoriKas::sistemByKode(KategoriKas::JIMPITAN)->id,
                    'nominal' => $uangDiterima,
                    'keterangan' => sprintf('Jimpitan %s — Regu %s, %s (%d petugas)',
                        $periode->kode, $zona?->nama ?? 'tanpa zona', $tanggal, $tugas->count()),
                    'setoran_id' => $setoran->id,
                ], SumberKas::Jimpitan, StatusKas::Diverifikasi, $oleh);
            }

            AuditLogger::catat('regu.setor', $setoran, null, [
                'regu' => $zona?->nama ?? 'tanpa zona', 'tanggal' => $tanggal, 'tugas' => $tugas->pluck('id')->all(),
                'total_tercatat' => $total, 'uang_diterima_admin' => $uangDiterima,
            ], $oleh);

            return $setoran;
        });
    }
}
