<?php

namespace App\Modules\Regu\Support;

use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Support\Kehadiran;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Regu\Models\SerahanRegu;
use App\Modules\Regu\Models\SetoranRegu;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Regu (K-34) = semua petugas yang dijadwalkan pada periode + tanggal + zona yang sama.
 * Jadwal tanpa zona membentuk satu regu "Tanpa zona" untuk tanggal itu.
 *
 * Menyusun ringkasan "realtime" regu: anggota & total masing-masing, rumah sudah/belum ditarik
 * beserta pencatatnya, total uang regu, dan setoran yang sudah dibuat.
 */
final class PenentuRegu
{
    /** @return array{periode_id: string, tanggal: string, zona_id: string|null} */
    public static function kunciDariTugas(TugasPetugas $tugas): array
    {
        $tugas->loadMissing('jadwal');

        return [
            'periode_id' => $tugas->periode_id,
            'tanggal' => $tugas->jadwal->tanggal_tugas->toDateString(),
            'zona_id' => $tugas->jadwal->zona_id,
        ];
    }

    /** @return Collection<int, TugasPetugas> */
    public static function anggota(string $periodeId, string $tanggal, ?string $zonaId): Collection
    {
        return TugasPetugas::query()
            ->with(['petugas.user', 'jadwal.absensi'])
            ->where('periode_id', $periodeId)
            ->where('status', '!=', StatusTugas::Dibatalkan->value)
            ->whereHas('jadwal', fn (Builder $q) => self::filterJadwal($q, $tanggal, $zonaId))
            ->get()
            ->sortBy(fn (TugasPetugas $t) => $t->petugas->kode_petugas)
            ->values();
    }

    /**
     * Semua regu pada satu tanggal (untuk halaman pantau Admin).
     *
     * @return array<int, array<string, mixed>>
     */
    public static function semuaRegu(PeriodeJimpitan $periode, string $tanggal): array
    {
        $zonaIds = JadwalPetugas::query()
            ->where('periode_id', $periode->id)
            ->whereDate('tanggal_tugas', $tanggal)
            ->where('status', StatusJadwal::Terjadwal->value)
            ->distinct()->pluck('zona_id');

        $zona = Zona::withTrashed()->whereIn('id', $zonaIds->filter())->get()->keyBy('id');

        return $zonaIds
            ->map(fn (?string $id) => self::ringkasan($periode, $tanggal, $id === null ? null : $zona[$id]))
            ->sortBy(fn (array $r) => [$r['regu']['zona'] === null ? 1 : 0, $r['regu']['zona']['urutan'] ?? 0, $r['regu']['nama']])
            ->values()
            ->all();
    }

    /** @return array<string, mixed> */
    public static function ringkasan(PeriodeJimpitan $periode, string $tanggal, ?Zona $zona): array
    {
        $anggota = self::anggota($periode->id, $tanggal, $zona?->id);
        $tugasIds = $anggota->pluck('id');

        // Pencatatan milik anggota regu (dasar total uang regu).
        $milikRegu = PencatatanJimpitan::query()
            ->whereIn('tugas_id', $tugasIds)
            ->whereIn('status_data', [StatusData::Aktif->value, StatusData::Konflik->value])
            ->get();
        $aktifRegu = $milikRegu->where('status_data', StatusData::Aktif);

        // Rumah wilayah regu + rumah lain yang kebetulan dicatat anggota regu.
        $rumah = Rumah::query()->with('zona')
            ->where(fn (Builder $q) => $q
                ->where(fn (Builder $q) => $q->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
                    ->when($zona, fn (Builder $q) => $q->where('zona_id', $zona->id)))
                ->orWhereIn('id', $milikRegu->pluck('rumah_id')))
            ->orderBy('kode_rumah')
            ->get();

        // Status tiap rumah pada periode ini, siapa pun pencatatnya.
        $pencatatanRumah = PencatatanJimpitan::query()->with('petugas.user')
            ->where('periode_id', $periode->id)
            ->whereIn('rumah_id', $rumah->pluck('id'))
            ->whereIn('status_data', [StatusData::Aktif->value, StatusData::Konflik->value])
            ->orderBy('dicatat_at_perangkat')
            ->get()
            ->groupBy('rumah_id');

        // Label ketua zona (2026-12-09): peta petugas_id => nama zona yang dipimpinnya,
        // dimuat sekali untuk semua petugas yang tampil di ringkasan ini (tanpa N+1).
        $petaKetua = Zona::query()
            ->whereIn('ketua_petugas_id', $anggota->pluck('petugas_id')
                ->merge($pencatatanRumah->flatten()->pluck('petugas_id'))->unique()->all())
            ->pluck('nama', 'ketua_petugas_id');

        $barisRumah = $rumah->map(function (Rumah $r) use ($pencatatanRumah, $petaKetua) {
            $daftar = $pencatatanRumah->get($r->id, collect());
            $aktif = $daftar->firstWhere('status_data', StatusData::Aktif);

            return [
                'rumah_id' => $r->id,
                'kode_rumah' => $r->kode_rumah,
                'alamat' => $r->alamat,
                'nama_kepala_keluarga' => $r->nama_kepala_keluarga,
                'nominal_default' => $r->nominal_default,
                'status_hunian' => $r->status_hunian->value,
                'sudah_ditarik' => $aktif !== null,
                'ada_konflik' => $daftar->contains('status_data', StatusData::Konflik),
                'pencatatan' => $aktif === null ? null : [
                    'id' => $aktif->id,
                    'status' => $aktif->status->value,
                    'nominal_tagihan' => $aktif->nominal_tagihan,
                    'nominal_diterima' => $aktif->nominal_diterima,
                    'metode_input' => $aktif->metode_input->value,
                    'dicatat_at' => WaktuServer::iso($aktif->dicatat_at_perangkat),
                    'petugas' => ['id' => $aktif->petugas_id, 'kode_petugas' => $aktif->petugas->kode_petugas, 'nama' => $aktif->petugas->user->nama, 'ketua_zona' => $petaKetua->get($aktif->petugas_id)],
                ],
            ];
        });

        $barisAnggota = $anggota->map(function (TugasPetugas $t) use ($aktifRegu, $milikRegu, $petaKetua) {
            $milik = $aktifRegu->where('tugas_id', $t->id);
            $absensi = $t->jadwal->absensi;

            return [
                'tugas_id' => $t->id,
                'petugas' => ['id' => $t->petugas_id, 'kode_petugas' => $t->petugas->kode_petugas, 'nama' => $t->petugas->user->nama, 'ketua_zona' => $petaKetua->get($t->petugas_id)],
                'status_tugas' => $t->status->value,
                'absensi' => $absensi === null ? null : [
                    'status' => $absensi->status->value,
                    'waktu_masuk' => WaktuServer::iso($absensi->waktu_masuk),
                    'waktu_pulang' => WaktuServer::iso($absensi->waktu_pulang),
                    // Rekap gabungan 2026-12-08 (aditif): status kehadiran tampil per anggota —
                    // absen masuk saja tidak cukup; harus ada penarikan atau konfirmasi manual.
                    'dihitung_hadir' => Kehadiran::terhitungHadir($t->jadwal, $absensi, WaktuServer::hariIni()),
                    'konfirmasi_manual' => $absensi->konfirmasi_manual_at !== null,
                ],
                'jumlah_rumah' => $milik->count(),
                'total_diterima' => (int) $milik->sum('nominal_diterima'),
                'jumlah_konflik' => $milikRegu->where('tugas_id', $t->id)->where('status_data', StatusData::Konflik)->count(),
                'uang_diserahkan' => $t->uang_diserahkan,
                'diserahkan_at' => WaktuServer::iso($t->diserahkan_at),
            ];
        });

        $statusAnggota = $anggota->map(fn (TugasPetugas $t) => $t->status);
        $sudahSerah = $statusAnggota->filter(fn (StatusTugas $s) => in_array($s, [StatusTugas::Diserahkan, StatusTugas::Diverifikasi], true))->count();
        $diverifikasi = $statusAnggota->filter(fn (StatusTugas $s) => $s === StatusTugas::Diverifikasi)->count();

        $setoran = SetoranRegu::query()->with('kas')
            ->where('periode_id', $periode->id)->whereDate('tanggal_tugas', $tanggal)
            ->when($zona, fn ($q) => $q->where('zona_id', $zona->id), fn ($q) => $q->whereNull('zona_id'))
            ->orderBy('created_at')->get();

        // Penyerahan bersama (desain 2026-12-08): selesai = semua rumah wilayah regu sudah
        // tercatat (dibayar atau KOSONG) dan tidak ada konflik yang menunggu Admin.
        $jumlahRumah = $barisRumah->count();
        $belumDitarik = $barisRumah->where('sudah_ditarik', false)->count();
        $jumlahKonflik = $milikRegu->where('status_data', StatusData::Konflik)->count();
        $selesai = $jumlahRumah > 0 && $belumDitarik === 0 && $jumlahKonflik === 0;
        $bisaSerahkan = $selesai && $anggota->contains(fn (TugasPetugas $t) => $t->status->bisaDiubahPetugas());

        $serahan = SerahanRegu::query()->with('penekan.user')
            ->where('periode_id', $periode->id)->whereDate('tanggal_tugas', $tanggal)
            ->when($zona, fn ($q) => $q->where('zona_id', $zona->id), fn ($q) => $q->whereNull('zona_id'))
            ->orderByDesc('created_at')->first();

        return [
            'regu' => [
                'nama' => $zona === null ? 'Tanpa zona' : $zona->nama,
                'periode' => ['id' => $periode->id, 'kode' => $periode->kode, 'status' => $periode->status->value],
                'tanggal_tugas' => $tanggal,
                'zona' => $zona === null ? null : ['id' => $zona->id, 'nama' => $zona->nama, 'urutan' => $zona->urutan],
                'status' => match (true) {
                    $anggota->isEmpty() => 'tanpa_anggota',
                    $diverifikasi === $anggota->count() => 'sudah_disetor',
                    $sudahSerah === $anggota->count() => 'siap_disetor',
                    default => 'berlangsung',
                },
            ],
            'ringkasan' => [
                'jumlah_rumah' => $jumlahRumah,
                'sudah_ditarik' => $barisRumah->where('sudah_ditarik', true)->count(),
                'belum_ditarik' => $belumDitarik,
                'selesai' => $selesai,
                'bisa_serahkan' => $bisaSerahkan,
                'total_tagihan' => (int) $aktifRegu->sum('nominal_tagihan'),
                'total_diterima' => (int) $aktifRegu->sum('nominal_diterima'),
                'per_status' => collect(StatusPencatatan::cases())->mapWithKeys(fn ($s) => [$s->value => $aktifRegu->where('status', $s)->count()]),
                'jumlah_konflik' => $milikRegu->where('status_data', StatusData::Konflik)->count(),
                'anggota_total' => $anggota->count(),
                'anggota_sudah_absen' => $anggota->filter(fn (TugasPetugas $t) => $t->jadwal->absensi !== null)->count(),
                'anggota_sudah_serah' => $sudahSerah,
                'anggota_diverifikasi' => $diverifikasi,
            ],
            'anggota' => $barisAnggota->values()->all(),
            'rumah' => $barisRumah->values()->all(),
            'serahan' => $serahan === null ? null : [
                'id' => $serahan->id,
                'diserahkan_oleh' => [
                    'id' => $serahan->diserahkan_oleh,
                    'kode_petugas' => $serahan->penekan?->kode_petugas,
                    'nama' => $serahan->penekan?->user?->nama,
                    'ketua_zona' => $petaKetua->get($serahan->diserahkan_oleh),
                ],
                'jumlah_tugas' => $serahan->jumlah_tugas,
                'total_tercatat' => $serahan->total_tercatat,
                'ada_foto' => $serahan->foto_path !== null,
                'dibuat_at' => WaktuServer::iso($serahan->created_at),
            ],
            'setoran' => $setoran->map(fn (SetoranRegu $s) => [
                'id' => $s->id,
                'jumlah_tugas' => $s->jumlah_tugas,
                'total_tercatat' => $s->total_tercatat,
                'uang_diterima_admin' => $s->uang_diterima_admin,
                'selisih' => $s->selisih,
                'kas_nomor' => $s->kas?->nomor,
                'created_at' => WaktuServer::iso($s->created_at),
            ])->values()->all(),
            'waktu_server' => WaktuServer::iso(WaktuServer::sekarang()),
        ];
    }

    /**
     * Status penyelesaian regu untuk gerbang aturan (serahkan bersama, absen pulang mode regu,
     * penutupan absen masuk). Satu sumber kebenaran: diturunkan dari ringkasan regu.
     *
     * @return array{selesai: bool, jumlah_rumah: int, belum_ditarik: int, jumlah_konflik: int}
     */
    public static function statusSelesai(PeriodeJimpitan $periode, string $tanggal, ?Zona $zona): array
    {
        $r = self::ringkasan($periode, $tanggal, $zona)['ringkasan'];

        return [
            'selesai' => $r['selesai'],
            'jumlah_rumah' => $r['jumlah_rumah'],
            'belum_ditarik' => $r['belum_ditarik'],
            'jumlah_konflik' => $r['jumlah_konflik'],
        ];
    }

    private static function filterJadwal(Builder $q, string $tanggal, ?string $zonaId): void
    {
        $q->whereDate('tanggal_tugas', $tanggal)
            ->where('status', StatusJadwal::Terjadwal->value)
            ->when($zonaId, fn (Builder $q) => $q->where('zona_id', $zonaId), fn (Builder $q) => $q->whereNull('zona_id'));
    }
}
