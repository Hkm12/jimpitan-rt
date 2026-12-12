<?php

namespace App\Modules\Laporan\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Jimpitan\Models\VerifikasiLunasBulanan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Kas\Enums\BukuKas;
use App\Modules\Kas\Enums\StatusKas;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Kas\Support\SaldoKas;
use App\Modules\Laporan\Support\EksporCsv;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Periode\Support\BulanPenarikan;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * WA-12: Laporan. Setiap laporan tersedia sebagai JSON (untuk tampilan & cetak di Web Admin)
 * atau CSV (`?format=csv`) yang bisa dibuka di Excel (A-99).
 */
class LaporanController extends Controller
{
    /** Rekap jimpitan satu periode per rumah, termasuk rumah yang tidak didatangi (A-26). */
    public function jimpitan(Request $request): JsonResponse|StreamedResponse
    {
        $data = $request->validate(['periode_id' => ['required', 'uuid', 'exists:periode_jimpitan,id'], 'format' => ['sometimes', 'in:json,csv']]);
        $periode = PeriodeJimpitan::query()->findOrFail($data['periode_id']);

        $baris = DB::table('rumah as r')
            ->leftJoin('zona as z', 'z.id', '=', 'r.zona_id')
            ->leftJoin('pencatatan_jimpitan as p', fn ($j) => $j->on('p.rumah_id', '=', 'r.id')
                ->where('p.periode_id', $periode->id)->where('p.status_data', StatusData::Aktif->value))
            ->leftJoin('petugas as pt', 'pt.id', '=', 'p.petugas_id')
            ->leftJoin('users as u', 'u.id', '=', 'pt.user_id')
            ->where(fn ($q) => $q->whereNotNull('p.id')
                ->orWhere(fn ($q) => $q->whereNull('r.deleted_at')->where('r.status_hunian', '!=', StatusHunian::TidakAktif->value)))
            ->orderBy('r.kode_rumah')
            ->get([
                'r.kode_rumah', 'r.alamat', 'r.nama_kepala_keluarga', 'z.nama as zona',
                DB::raw('coalesce(p.nominal_tagihan, r.nominal_default) as nominal_tagihan'),
                'p.nominal_diterima', 'p.status', 'p.metode_input', 'p.catatan', 'pt.kode_petugas', 'u.nama as nama_petugas',
            ])
            ->map(fn ($b) => [
                'kode_rumah' => $b->kode_rumah,
                'alamat' => $b->alamat,
                'nama_kepala_keluarga' => $b->nama_kepala_keluarga,
                'zona' => $b->zona,
                'nominal_tagihan' => (int) $b->nominal_tagihan,
                'nominal_diterima' => (int) ($b->nominal_diterima ?? 0),
                'kekurangan' => $b->status === null || $b->status === StatusPencatatan::TidakAdaPenghuni->value
                    ? 0 : max(0, (int) $b->nominal_tagihan - (int) $b->nominal_diterima),
                'status' => $b->status ?? 'tidak_didatangi',
                'metode_input' => $b->metode_input,
                'petugas' => $b->nama_petugas === null ? null : "{$b->nama_petugas} ({$b->kode_petugas})",
                'catatan' => $b->catatan,
            ]);

        $perStatus = collect([...array_column(StatusPencatatan::cases(), 'value'), 'tidak_didatangi'])
            ->mapWithKeys(fn ($s) => [$s => $baris->where('status', $s)->count()]);
        $tercatat = $baris->where('status', '!=', 'tidak_didatangi');

        $laporan = [
            'judul' => "Rekap Jimpitan {$periode->kode}",
            'rt' => DaftarPengaturan::ambil('rt.nama'),
            'periode' => ['id' => $periode->id, 'kode' => $periode->kode, 'tanggal_mulai' => $periode->tanggal_mulai->toDateString(),
                'tanggal_selesai' => $periode->tanggal_selesai->toDateString(), 'status' => $periode->status->value],
            'ringkasan' => [
                'jumlah_rumah' => $baris->count(),
                'per_status' => $perStatus,
                'total_tagihan_tercatat' => (int) $tercatat->sum('nominal_tagihan'),
                'total_diterima' => (int) $baris->sum('nominal_diterima'),
                'total_kekurangan' => (int) $baris->sum('kekurangan'),
            ],
            'baris' => $baris->values(),
        ];

        if (($data['format'] ?? 'json') === 'csv') {
            return EksporCsv::respon("jimpitan-{$periode->kode}.csv",
                ['Kode Rumah', 'Alamat', 'Kepala Keluarga', 'Zona', 'Tagihan', 'Diterima', 'Kekurangan', 'Status', 'Metode', 'Petugas', 'Catatan'],
                $baris->map(fn ($b) => array_values($b)));
        }

        return ApiResponse::data($laporan);
    }

    /** Tunggakan per rumah dalam rentang tanggal periode (A-25): kekurangan dari status sebagian/belum bayar. */
    public function tunggakan(Request $request): JsonResponse|StreamedResponse
    {
        $data = $this->rentang($request);

        $baris = DB::table('pencatatan_jimpitan as p')
            ->join('periode_jimpitan as pr', 'pr.id', '=', 'p.periode_id')
            ->join('rumah as r', 'r.id', '=', 'p.rumah_id')
            ->leftJoin('zona as z', 'z.id', '=', 'r.zona_id')
            ->where('p.status_data', StatusData::Aktif->value)
            ->whereIn('p.status', [StatusPencatatan::Sebagian->value, StatusPencatatan::BelumBayar->value])
            ->where('pr.tanggal_mulai', '>=', $data['dari'])
            ->where('pr.tanggal_mulai', '<=', $data['sampai'])
            ->groupBy('r.id', 'r.kode_rumah', 'r.alamat', 'r.nama_kepala_keluarga', 'z.nama')
            ->havingRaw('sum(p.nominal_tagihan - p.nominal_diterima) > 0')
            ->orderByRaw('sum(p.nominal_tagihan - p.nominal_diterima) DESC')
            ->get([
                'r.kode_rumah', 'r.alamat', 'r.nama_kepala_keluarga', 'z.nama as zona',
                DB::raw('count(*) as jumlah_minggu'),
                DB::raw("count(*) FILTER (WHERE p.status = 'belum_bayar') as minggu_belum_bayar"),
                DB::raw('sum(p.nominal_tagihan - p.nominal_diterima) as total_kekurangan'),
            ])
            ->map(fn ($b) => [
                'kode_rumah' => $b->kode_rumah, 'alamat' => $b->alamat, 'nama_kepala_keluarga' => $b->nama_kepala_keluarga,
                'zona' => $b->zona, 'jumlah_minggu' => (int) $b->jumlah_minggu,
                'minggu_belum_bayar' => (int) $b->minggu_belum_bayar, 'total_kekurangan' => (int) $b->total_kekurangan,
            ]);

        if ($data['format'] === 'csv') {
            return EksporCsv::respon("tunggakan-{$data['dari']}-{$data['sampai']}.csv",
                ['Kode Rumah', 'Alamat', 'Kepala Keluarga', 'Zona', 'Minggu Kurang', 'Minggu Belum Bayar', 'Total Kekurangan'],
                $baris->map(fn ($b) => array_values($b)));
        }

        return ApiResponse::data([
            'judul' => 'Laporan Tunggakan Jimpitan',
            'rt' => DaftarPengaturan::ambil('rt.nama'),
            'dari' => $data['dari'], 'sampai' => $data['sampai'],
            'ringkasan' => ['jumlah_rumah' => $baris->count(), 'total_kekurangan' => (int) $baris->sum('total_kekurangan')],
            'baris' => $baris->values(),
        ]);
    }

    /** Kinerja petugas: kehadiran, rumah dicatat, uang, selisih verifikasi. */
    public function petugas(Request $request): JsonResponse|StreamedResponse
    {
        $data = $this->rentang($request);
        // Aturan kehadiran 2026-12-08: hadir = absensi DAN (penarikan >= 1 ATAU konfirmasi
        // manual); masa tenggang absensi (tanggal >= hari ini - 1) masih dihitung hadir
        // sementara. Penilaian final (tidak_hadir) hanya untuk tanggal yang tenggangnya lewat.
        $batasAbsen = WaktuServer::hariIni()->subDay()->toDateString();

        $baris = DB::table('petugas as pt')
            ->join('users as u', 'u.id', '=', 'pt.user_id')
            ->join('jadwal_petugas as j', fn ($q) => $q->on('j.petugas_id', '=', 'pt.id')->where('j.status', 'terjadwal')
                ->whereBetween('j.tanggal_tugas', [$data['dari'], $data['sampai']]))
            ->leftJoin('absensi_petugas as a', 'a.jadwal_id', '=', 'j.id')
            ->leftJoin('tugas_petugas as t', 't.jadwal_id', '=', 'j.id')
            ->leftJoinSub(
                DB::table('pencatatan_jimpitan')->selectRaw('tugas_id, count(*) as jumlah')
                    ->where('status_data', StatusData::Aktif->value)->groupBy('tugas_id'),
                'pc',
                fn ($q) => $q->on('pc.tugas_id', '=', 't.id'),
            )
            ->groupBy('pt.id', 'pt.kode_petugas', 'u.nama')
            ->orderBy('pt.kode_petugas')
            ->get([
                'pt.id', 'pt.kode_petugas', 'u.nama',
                DB::raw('count(j.id) as jumlah_jadwal'),
                DB::raw("count(a.id) FILTER (WHERE a.id IS NOT NULL AND (coalesce(pc.jumlah, 0) >= 1 OR a.konfirmasi_manual_at IS NOT NULL OR j.tanggal_tugas >= '{$batasAbsen}')) as hadir"),
                DB::raw("count(j.id) FILTER (WHERE j.tanggal_tugas < '{$batasAbsen}' AND (a.id IS NULL OR (coalesce(pc.jumlah, 0) = 0 AND a.konfirmasi_manual_at IS NULL))) as tidak_hadir"),
                DB::raw("count(a.id) FILTER (WHERE a.sumber_masuk = 'offline' OR a.sumber_pulang = 'offline') as absensi_offline"),
                DB::raw("count(t.id) FILTER (WHERE t.status = 'diverifikasi') as tugas_diverifikasi"),
            ]);

        $pencatatan = DB::table('pencatatan_jimpitan as p')
            ->join('tugas_petugas as t', 't.id', '=', 'p.tugas_id')
            ->join('jadwal_petugas as j', 'j.id', '=', 't.jadwal_id')
            ->where('p.status_data', StatusData::Aktif->value)
            ->whereBetween('j.tanggal_tugas', [$data['dari'], $data['sampai']])
            ->groupBy('p.petugas_id')
            ->get(['p.petugas_id', DB::raw('count(*) as rumah'), DB::raw('sum(p.nominal_diterima) as diterima'),
                DB::raw("count(*) FILTER (WHERE p.metode_input = 'manual') as manual")])
            ->keyBy('petugas_id');

        $verifikasi = DB::table('verifikasi_tugas as v')
            ->join('tugas_petugas as t', 't.id', '=', 'v.tugas_id')
            ->join('jadwal_petugas as j', 'j.id', '=', 't.jadwal_id')
            ->where('v.keputusan', 'disetujui')
            ->whereBetween('j.tanggal_tugas', [$data['dari'], $data['sampai']])
            ->groupBy('t.petugas_id')
            ->get(['t.petugas_id', DB::raw('sum(v.uang_diterima_admin) as uang_diterima'), DB::raw('sum(v.selisih) as selisih')])
            ->keyBy('petugas_id');

        $denda = DB::table('denda_petugas')
            ->whereBetween('tanggal_tugas', [$data['dari'], $data['sampai']])
            ->groupBy('petugas_id')
            ->get(['petugas_id',
                DB::raw("coalesce(sum(nominal) FILTER (WHERE status <> 'dibebaskan'), 0) as denda"),
                DB::raw("coalesce(sum(nominal) FILTER (WHERE status = 'belum_dibayar'), 0) as denda_belum_dibayar")])
            ->keyBy('petugas_id');

        $hasil = $baris->map(fn ($b) => [
            'kode_petugas' => $b->kode_petugas,
            'nama' => $b->nama,
            'jumlah_jadwal' => (int) $b->jumlah_jadwal,
            'hadir' => (int) $b->hadir,
            'tidak_hadir' => (int) $b->tidak_hadir,
            'absensi_offline' => (int) $b->absensi_offline,
            'rumah_dicatat' => (int) ($pencatatan[$b->id]->rumah ?? 0),
            'input_manual' => (int) ($pencatatan[$b->id]->manual ?? 0),
            'total_tercatat' => (int) ($pencatatan[$b->id]->diterima ?? 0),
            'uang_diterima_admin' => (int) ($verifikasi[$b->id]->uang_diterima ?? 0),
            'selisih_verifikasi' => (int) ($verifikasi[$b->id]->selisih ?? 0),
            'tugas_diverifikasi' => (int) $b->tugas_diverifikasi,
            'denda' => (int) ($denda[$b->id]->denda ?? 0),
            'denda_belum_dibayar' => (int) ($denda[$b->id]->denda_belum_dibayar ?? 0),
        ]);

        if ($data['format'] === 'csv') {
            return EksporCsv::respon("petugas-{$data['dari']}-{$data['sampai']}.csv",
                ['Kode', 'Nama', 'Jadwal', 'Hadir', 'Tidak Hadir', 'Absensi Offline', 'Rumah Dicatat', 'Input Manual',
                    'Total Tercatat', 'Uang Diterima Admin', 'Selisih Verifikasi', 'Tugas Diverifikasi', 'Denda', 'Denda Belum Dibayar'],
                $hasil->map(fn ($b) => array_values($b)));
        }

        return ApiResponse::data([
            'judul' => 'Laporan Kinerja Petugas',
            'rt' => DaftarPengaturan::ambil('rt.nama'),
            'dari' => $data['dari'], 'sampai' => $data['sampai'],
            'baris' => $hasil->values(),
        ]);
    }

    /** Buku kas: saldo awal, transaksi terverifikasi dengan saldo berjalan, ringkasan per kategori. */
    public function kas(Request $request): JsonResponse|StreamedResponse
    {
        $data = $this->rentang($request);
        $buku = BukuKas::tryFrom((string) $request->query('buku')) ?? BukuKas::KasRt;
        $awal = SaldoKas::hitung(sebelumTanggal: $data['dari'], buku: $buku)['saldo'];

        $saldo = $awal;
        $transaksi = KasTransaksi::query()->with('kategori')
            ->where('status', StatusKas::Diverifikasi->value)
            ->where('buku', $buku->value)
            ->whereBetween('tanggal', [$data['dari'], $data['sampai']])
            ->orderBy('tanggal')->orderBy('diverifikasi_at')->orderBy('nomor')
            ->get()
            ->map(function (KasTransaksi $k) use (&$saldo) {
                $masuk = $k->jenis->value === 'masuk' ? $k->nominal : 0;
                $keluar = $k->jenis->value === 'keluar' ? $k->nominal : 0;
                $saldo += $masuk - $keluar;

                return [
                    'tanggal' => $k->tanggal->toDateString(), 'nomor' => $k->nomor, 'kategori' => $k->kategori->nama,
                    'keterangan' => $k->keterangan, 'masuk' => $masuk, 'keluar' => $keluar, 'saldo' => $saldo,
                ];
            });

        $perKategori = $transaksi->groupBy('kategori')->map(fn ($g, $nama) => [
            'kategori' => $nama, 'masuk' => (int) $g->sum('masuk'), 'keluar' => (int) $g->sum('keluar'),
        ])->values();

        if ($data['format'] === 'csv') {
            return EksporCsv::respon(($buku === BukuKas::Denda ? 'kas-denda' : 'kas')."-{$data['dari']}-{$data['sampai']}.csv",
                ['Tanggal', 'Nomor', 'Kategori', 'Keterangan', 'Masuk', 'Keluar', 'Saldo'],
                collect([['', '', '', 'Saldo awal', '', '', $awal]])->concat($transaksi->map(fn ($b) => array_values($b))));
        }

        return ApiResponse::data([
            'judul' => $buku === BukuKas::Denda ? 'Laporan Kas Denda Petugas' : 'Laporan Buku Kas',
            'buku' => $buku->value,
            'rt' => DaftarPengaturan::ambil('rt.nama'),
            'dari' => $data['dari'], 'sampai' => $data['sampai'],
            'ringkasan' => [
                'saldo_awal' => $awal,
                'total_masuk' => (int) $transaksi->sum('masuk'),
                'total_keluar' => (int) $transaksi->sum('keluar'),
                'saldo_akhir' => $saldo,
            ],
            'per_kategori' => $perKategori,
            'baris' => $transaksi->values(),
        ]);
    }

    /**
     * Laporan Bulanan Web Admin (permintaan Ilham 2026-12-12): tabel per rumah per zona
     * mirip Rekap Bulanan aplikasi petugas — kolom per Sabtu dalam bulan itu, total,
     * target, status lunas/kurang, keterangan tunggakan dua lapis — ditambah ringkasan
     * per Sabtu (petugas bertugas, petugas pencatat, total terkumpul, rumah tercatat).
     * Angka resmi: hanya pencatatan aktif pada tugas terverifikasi, sama seperti
     * MobileRekapBulananController (PosisiBulanan hanyaTerverifikasi).
     */
    public function bulanan(Request $request): JsonResponse
    {
        $data = $request->validate([
            'tahun' => ['sometimes', 'integer', 'min:2000', 'max:2100'],
            'bulan' => ['sometimes', 'integer', 'min:1', 'max:12'],
        ]);
        $sekarang = WaktuServer::hariIni();
        $tahun = (int) ($data['tahun'] ?? $sekarang->year);
        $bulan = (int) ($data['bulan'] ?? $sekarang->month);
        $target = PosisiBulanan::target();

        $rentang = BulanPenarikan::rentangTanggalMulai($tahun, $bulan);
        $periode = PeriodeJimpitan::query()
            ->whereDate('tanggal_mulai', '>=', $rentang['mulai'])
            ->whereDate('tanggal_mulai', '<', $rentang['akhir'])
            ->orderBy('tanggal_mulai')
            ->get();
        $minggu = $periode->map(fn (PeriodeJimpitan $p, int $i) => [
            'periode_id' => $p->id,
            'label' => 'Mg '.($i + 1),
            'tanggal_mulai' => $p->tanggal_mulai->toDateString(),
            'tanggal_sabtu' => $p->tanggal_mulai->addDays(5)->toDateString(),
        ])->values()->all();

        $daftarZona = Zona::query()->orderBy('urutan')->orderBy('nama')->get();
        $daftarRumah = Rumah::query()
            ->whereIn('zona_id', $daftarZona->pluck('id'))
            ->where('status_hunian', '!=', StatusHunian::TidakAktif->value)
            ->orderBy('kode_rumah')
            ->get();
        $rumahPerZona = $daftarRumah->groupBy('zona_id');
        $zonaPerRumah = $daftarRumah->pluck('zona_id', 'id');

        $posisi = PosisiBulanan::hitungBanyak($daftarRumah, $tahun, $bulan, $target, hanyaTerverifikasi: true);
        $verifikasi = VerifikasiLunasBulanan::query()
            ->where('tahun', $tahun)->where('bulan', $bulan)
            ->whereIn('rumah_id', $daftarRumah->pluck('id'))
            ->get()->keyBy('rumah_id');

        // Sel mingguan + nama petugas pencatat: hanya pencatatan terverifikasi.
        $sel = [];
        $sabtu = []; // [zona_id][periode_id] => ringkasan
        if ($periode->isNotEmpty() && $daftarRumah->isNotEmpty()) {
            PencatatanJimpitan::query()
                ->join('tugas_petugas as tp', 'tp.id', '=', 'pencatatan_jimpitan.tugas_id')
                ->leftJoin('petugas as pt', 'pt.id', '=', 'pencatatan_jimpitan.petugas_id')
                ->leftJoin('users as u', 'u.id', '=', 'pt.user_id')
                ->whereIn('pencatatan_jimpitan.rumah_id', $daftarRumah->pluck('id'))
                ->whereIn('pencatatan_jimpitan.periode_id', $periode->pluck('id'))
                ->where('pencatatan_jimpitan.status_data', StatusData::Aktif->value)
                ->where('tp.status', StatusTugas::Diverifikasi->value)
                ->get([
                    'pencatatan_jimpitan.rumah_id', 'pencatatan_jimpitan.periode_id',
                    'pencatatan_jimpitan.nominal_diterima', 'u.nama as nama_petugas',
                ])
                ->each(function ($p) use (&$sel, &$sabtu, $zonaPerRumah) {
                    $sel[$p->rumah_id][$p->periode_id] = [
                        'nominal' => (int) $p->nominal_diterima,
                        'petugas' => $p->nama_petugas,
                    ];
                    $zonaId = $zonaPerRumah[$p->rumah_id] ?? null;
                    if ($zonaId === null) {
                        return;
                    }
                    $sabtu[$zonaId][$p->periode_id] ??= ['total_terkumpul' => 0, 'rumah_tercatat' => 0, 'pencatat' => []];
                    $sabtu[$zonaId][$p->periode_id]['total_terkumpul'] += (int) $p->nominal_diterima;
                    $sabtu[$zonaId][$p->periode_id]['rumah_tercatat']++;
                    if ($p->nama_petugas !== null) {
                        $sabtu[$zonaId][$p->periode_id]['pencatat'][$p->nama_petugas] = true;
                    }
                });
        }

        // Petugas bertugas per Sabtu per zona dari jadwal (regu yang menarik malam itu).
        $bertugas = [];
        if ($periode->isNotEmpty()) {
            DB::table('jadwal_petugas as j')
                ->join('petugas as pt', 'pt.id', '=', 'j.petugas_id')
                ->join('users as u', 'u.id', '=', 'pt.user_id')
                ->whereIn('j.periode_id', $periode->pluck('id'))
                ->whereIn('j.zona_id', $daftarZona->pluck('id'))
                ->where('j.status', 'terjadwal')
                ->orderBy('u.nama')
                ->get(['j.zona_id', 'j.periode_id', 'u.nama'])
                ->each(function ($j) use (&$bertugas) {
                    $bertugas[$j->zona_id][$j->periode_id][$j->nama] = true;
                });
        }

        $zonaData = $daftarZona->map(function (Zona $zona) use ($rumahPerZona, $posisi, $verifikasi, $periode, $sel, $sabtu, $bertugas, $target) {
            $rumahZona = $rumahPerZona->get($zona->id, collect());
            $jumlahLunas = 0;
            $terkumpul = 0;
            $tunggakanTotal = 0;

            $baris = $rumahZona->map(function (Rumah $r) use ($posisi, $verifikasi, $periode, $sel, &$jumlahLunas, &$terkumpul, &$tunggakanTotal) {
                $p = $posisi[$r->id];
                if ($p['mencapai_target']) {
                    $jumlahLunas++;
                }
                $terkumpul += $p['total'];
                $tunggakanTotal += array_sum(array_column($p['tunggakan'], 'nominal'));

                return [
                    'rumah' => [
                        'id' => $r->id,
                        'kode_rumah' => $r->kode_rumah,
                        'alamat' => $r->alamat,
                        'nomor_rumah' => $r->nomor_rumah,
                        'nama_kepala_keluarga' => $r->nama_kepala_keluarga,
                    ],
                    'sel' => $periode->map(fn (PeriodeJimpitan $per) => [
                        'periode_id' => $per->id,
                        'nominal' => $sel[$r->id][$per->id]['nominal'] ?? null,
                        'petugas' => $sel[$r->id][$per->id]['petugas'] ?? null,
                    ])->values()->all(),
                    'target' => $p['target'],
                    'saldo_awal' => $p['saldo_awal'],
                    'terbayar_bulan_ini' => $p['terbayar_bulan_ini'],
                    'total' => $p['total'],
                    'kurang' => max(0, $p['target'] - $p['total']),
                    'lunas' => $p['mencapai_target'],
                    'status' => PosisiBulanan::status($p, $verifikasi->has($r->id))->value,
                    'tunggakan' => $p['tunggakan'],
                    'keterangan' => $p['keterangan'],
                ];
            });

            return [
                'zona' => ['id' => $zona->id, 'nama' => $zona->nama, 'urutan' => $zona->urutan],
                'ringkasan' => [
                    'total_rumah' => $rumahZona->count(),
                    'jumlah_lunas' => $jumlahLunas,
                    'target_total' => $rumahZona->count() * $target,
                    'terkumpul' => $terkumpul,
                    'tunggakan_total' => $tunggakanTotal,
                ],
                'sabtu' => $periode->map(fn (PeriodeJimpitan $per, int $i) => [
                    'periode_id' => $per->id,
                    'label' => 'Mg '.($i + 1),
                    'tanggal_sabtu' => $per->tanggal_mulai->addDays(5)->toDateString(),
                    'petugas_bertugas' => array_keys($bertugas[$zona->id][$per->id] ?? []),
                    'petugas_mencatat' => array_keys($sabtu[$zona->id][$per->id]['pencatat'] ?? []),
                    'total_terkumpul' => $sabtu[$zona->id][$per->id]['total_terkumpul'] ?? 0,
                    'rumah_tercatat' => $sabtu[$zona->id][$per->id]['rumah_tercatat'] ?? 0,
                ])->values()->all(),
                'rumah' => $baris->values()->all(),
            ];
        });

        return ApiResponse::data([
            'tahun' => $tahun,
            'bulan' => $bulan,
            'target' => $target,
            'minggu' => $minggu,
            'zona' => $zonaData->values()->all(),
        ]);
    }

    /** @return array{dari: string, sampai: string, format: string} */
    private function rentang(Request $request): array
    {
        $data = $request->validate([
            'dari' => ['required', 'date_format:Y-m-d'],
            'sampai' => ['required', 'date_format:Y-m-d', 'after_or_equal:dari'],
            'format' => ['sometimes', 'in:json,csv'],
        ]);

        return ['dari' => $data['dari'], 'sampai' => $data['sampai'], 'format' => $data['format'] ?? 'json'];
    }
}
