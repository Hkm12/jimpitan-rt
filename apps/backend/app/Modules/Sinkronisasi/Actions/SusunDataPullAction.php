<?php

namespace App\Modules\Sinkronisasi\Actions;

use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Http\Resources\AbsensiResource;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Http\Resources\JadwalResource;
use App\Modules\Jadwal\Http\Resources\TugasResource;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Http\Resources\PencatatanMobileResource;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Jimpitan\Models\VerifikasiLunasBulanan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Enums\StatusPeriode;
use App\Modules\Periode\Http\Resources\PeriodeResource;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\QrRumah\Enums\StatusQr;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

/**
 * Menyusun data pull inkremental untuk Android (AP-09, docs/02-arsitektur.md §3).
 *
 * - cursor null → snapshot penuh; selain itu hanya baris dengan updated_at > cursor.
 * - Baris yang harus dihapus di HP dikirim dengan "dihapus": true (tombstone).
 * - Cursor baru = waktu mulai request dikurangi JEDA_AMAN detik, agar baris dari transaksi yang
 *   commit sedikit terlambat tidak terlewat. Klien melakukan upsert sehingga duplikat aman.
 */
final class SusunDataPullAction
{
    public const JEDA_AMAN_DETIK = 60;

    /** Jadwal/tugas/pencatatan yang dikirim hanya untuk periode yang berakhir dalam N hari terakhir. */
    public const JENDELA_HARI = 35;

    /**
     * Tugas + catatan verifikasi terakhir (mis. alasan penolakan) agar petugas tahu yang harus diperbaiki.
     *
     * @param  Collection<int, TugasPetugas>  $tugas
     * @return array<int, array<string, mixed>>
     */
    private function tugasDenganVerifikasi($tugas, Request $request): array
    {
        $terakhir = VerifikasiTugas::query()
            ->whereIn('tugas_id', $tugas->pluck('id'))
            ->orderByDesc('created_at')
            ->get(['tugas_id', 'keputusan', 'catatan'])
            ->unique('tugas_id')
            ->keyBy('tugas_id');

        return $tugas->map(fn (TugasPetugas $t) => (new TugasResource($t))->resolve($request) + [
            'keputusan_verifikasi' => $terakhir->get($t->id)?->keputusan?->value,
            'catatan_verifikasi' => $terakhir->get($t->id)?->catatan,
        ])->values()->all();
    }

    /**
     * Status lunas bulanan bulan berjalan (WIB) untuk semua rumah.
     *
     * Sengaja TIDAK disaring cursor: status ini berubah karena pencatatan, bukan karena
     * perubahan data rumah, jadi harus selalu segar setiap sinkronisasi. Di HP, status ini
     * ditampilkan saat petugas memindai QR rumah (sudah lunas / progres terbayar dari target).
     *
     * @return array<int, array<string, mixed>>
     */
    private function statusLunasBulanan(): array
    {
        $hariIni = WaktuServer::hariIni();
        $daftarRumah = Rumah::query()
            ->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
            ->get();

        $posisi = PosisiBulanan::hitungBanyak($daftarRumah, $hariIni->year, $hariIni->month);
        $terverifikasi = VerifikasiLunasBulanan::query()
            ->where('tahun', $hariIni->year)->where('bulan', $hariIni->month)
            ->pluck('rumah_id')->flip();

        return $daftarRumah->map(fn (Rumah $r) => [
            'rumah_id' => $r->id,
            'bulan' => $hariIni->format('Y-m'),
            'target' => $posisi[$r->id]['target'],
            'saldo_awal' => $posisi[$r->id]['saldo_awal'],
            'terbayar_bulan_ini' => $posisi[$r->id]['terbayar_bulan_ini'],
            'total' => $posisi[$r->id]['total'],
            'lunas' => $posisi[$r->id]['mencapai_target'],
            'terverifikasi' => $terverifikasi->has($r->id),
            'saldo_bulan_depan' => $posisi[$r->id]['saldo_akhir'],
            'tunggakan' => $posisi[$r->id]['tunggakan'],
            'keterangan' => $posisi[$r->id]['keterangan'],
        ])->values()->all();
    }

    /** @return array<string, mixed> */
    public function __invoke(Petugas $petugas, ?CarbonImmutable $cursor, Request $request): array
    {
        $mulai = WaktuServer::sekarang();
        $batasPeriode = WaktuServer::hariIni()->subDays(self::JENDELA_HARI)->toDateString();
        $sejak = fn (Builder $q, string $kolom = 'updated_at') => $cursor === null ? $q : $q->where($kolom, '>', $cursor);

        $periodeIds = PeriodeJimpitan::query()->where('tanggal_selesai', '>=', $batasPeriode)->pluck('id');

        $zona = $sejak(Zona::withTrashed())->get()->map(fn (Zona $z) => [
            'id' => $z->id, 'nama' => $z->nama, 'urutan' => $z->urutan, 'dihapus' => $z->trashed(),
        ]);

        $rumah = $sejak(Rumah::withTrashed())->get()->map(fn (Rumah $r) => [
            'id' => $r->id,
            'kode_rumah' => $r->kode_rumah,
            'zona_id' => $r->zona_id,
            'alamat' => $r->alamat,
            'nomor_rumah' => $r->nomor_rumah,
            'nama_kepala_keluarga' => $r->nama_kepala_keluarga,
            'nominal_default' => $r->nominal_default,
            'status_hunian' => $r->status_hunian->value,
            // A-28: rumah tidak_aktif tidak muncul di HP.
            'dihapus' => $r->trashed() || $r->status_hunian === StatusHunian::TidakAktif,
        ]);

        $qr = $sejak(QrRumah::query())->get()->map(fn (QrRumah $q) => [
            'id' => $q->id,
            'rumah_id' => $q->rumah_id,
            'isi_qr' => $q->status === StatusQr::Aktif ? $q->isiQr() : null,
            'dihapus' => $q->status !== StatusQr::Aktif,
        ]);

        $periode = $sejak(PeriodeJimpitan::query()->whereIn('id', $periodeIds))->orderBy('tanggal_mulai')->get();

        $jadwal = $sejak(JadwalPetugas::query()->with('zona')
            ->where('petugas_id', $petugas->id)->whereIn('periode_id', $periodeIds))->get();

        $tugas = $sejak(TugasPetugas::query()->with('jadwal')
            ->where('petugas_id', $petugas->id)->whereIn('periode_id', $periodeIds))->get();

        $absensi = $sejak(AbsensiPetugas::query()->with('jadwal')
            ->where('petugas_id', $petugas->id)
            ->whereHas('jadwal', fn ($q) => $q->whereIn('periode_id', $periodeIds)))->get();

        $pencatatanSaya = $sejak(PencatatanJimpitan::query()
            ->where('petugas_id', $petugas->id)->whereIn('periode_id', $periodeIds))->get();

        // Pencatatan petugas lain pada periode dibuka: hanya penanda "rumah sudah dicatat".
        $periodeDibuka = PeriodeJimpitan::query()->where('status', StatusPeriode::Dibuka->value)->pluck('id');
        $pencatatanLain = $sejak(PencatatanJimpitan::query()
            ->where('petugas_id', '!=', $petugas->id)->whereIn('periode_id', $periodeDibuka))
            ->with('petugas.user')
            ->get(['id', 'periode_id', 'rumah_id', 'petugas_id', 'status_data', 'dicatat_at_perangkat'])
            ->map(fn (PencatatanJimpitan $p) => [
                'id' => $p->id, 'periode_id' => $p->periode_id, 'rumah_id' => $p->rumah_id,
                'milik_saya' => false, 'status_data' => $p->status_data->value,
                // K-36: nama pencatat agar petugas tahu rumah ini ditarik siapa (tanpa nominal).
                'petugas_kode' => $p->petugas?->kode_petugas,
                'petugas_nama' => $p->petugas?->user?->nama,
                // Kunci Zona Permanen (2026-12-09): jam pencatatan untuk teks "sudah dicatat pukul …".
                'dicatat_at_perangkat' => WaktuServer::iso($p->dicatat_at_perangkat),
            ]);

        return [
            'cursor' => $mulai->subSeconds(self::JEDA_AMAN_DETIK)->format('Y-m-d\TH:i:s.u\Z'), // UTC, aman di URL
            'snapshot_penuh' => $cursor === null,
            'waktu_server' => WaktuServer::iso($mulai),
            'epoch_ms' => (int) $mulai->getPreciseTimestamp(3),
            'pengaturan' => [
                'rt_nama' => DaftarPengaturan::ambil('rt.nama'),
                'versi_minimum' => DaftarPengaturan::ambil('mobile.versi_minimum'),
                'prefix_qr' => config('jimpitan.qr.prefix'),
                'target_bulanan' => PosisiBulanan::target(),
            ],
            'lunas_bulanan' => $this->statusLunasBulanan(),
            'zona' => $zona->values()->all(),
            'rumah' => $rumah->values()->all(),
            'qr' => $qr->values()->all(),
            'periode' => PeriodeResource::collection($periode)->resolve($request),
            'jadwal' => JadwalResource::collection($jadwal)->resolve($request),
            'tugas' => $this->tugasDenganVerifikasi($tugas, $request),
            'absensi' => AbsensiResource::collection($absensi)->resolve($request),
            'pencatatan' => array_merge(
                PencatatanMobileResource::collection($pencatatanSaya)->resolve($request),
                $pencatatanLain->values()->all(),
            ),
        ];
    }
}
