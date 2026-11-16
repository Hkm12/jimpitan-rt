<?php

namespace App\Modules\Dashboard\Http\Controllers;

use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Enums\StatusAbsensi;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Denda\Enums\StatusDenda;
use App\Modules\Denda\Models\DendaPetugas;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Kas\Enums\BukuKas;
use App\Modules\Kas\Enums\StatusKas;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Kas\Support\SaldoKas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/** WA-02: Ringkasan untuk halaman dashboard Web Admin. */
class DashboardController extends Controller
{
    private const JUMLAH_TREN = 8;

    public function index(): JsonResponse
    {
        $hariIni = WaktuServer::hariIni();
        $awalBulan = $hariIni->startOfMonth()->toDateString();

        $kasBulanIni = DB::table('kas_transaksi')->where('status', StatusKas::Diverifikasi->value)->where('buku', BukuKas::KasRt->value)
            ->where('tanggal', '>=', $awalBulan)->where('tanggal', '<=', $hariIni->toDateString())
            ->selectRaw("coalesce(sum(nominal) FILTER (WHERE jenis = 'masuk'), 0) AS masuk")
            ->selectRaw("coalesce(sum(nominal) FILTER (WHERE jenis = 'keluar'), 0) AS keluar")->first();

        $periode = PeriodeJimpitan::query()
            ->where('tanggal_mulai', '<=', $hariIni->toDateString())
            ->where('tanggal_selesai', '>=', $hariIni->toDateString())->first();

        $progres = null;
        if ($periode !== null) {
            $aktif = PencatatanJimpitan::query()->where('periode_id', $periode->id)->where('status_data', StatusData::Aktif->value);
            $progres = [
                'periode' => ['id' => $periode->id, 'kode' => $periode->kode, 'status' => $periode->status->value],
                'rumah_aktif' => Rumah::query()->where('status_hunian', '!=', StatusHunian::TidakAktif->value)->count(),
                'rumah_tercatat' => (clone $aktif)->count(),
                'total_diterima' => (int) (clone $aktif)->sum('nominal_diterima'),
                'per_status' => collect(StatusPencatatan::cases())->mapWithKeys(fn ($s) => [
                    $s->value => (clone $aktif)->where('status', $s->value)->count(),
                ]),
            ];
        }

        $tren = DB::table('periode_jimpitan as pr')
            ->leftJoin('pencatatan_jimpitan as p', fn ($j) => $j->on('p.periode_id', '=', 'pr.id')->where('p.status_data', StatusData::Aktif->value))
            ->where('pr.tanggal_mulai', '<=', $hariIni->toDateString())
            ->groupBy('pr.id', 'pr.kode', 'pr.tanggal_mulai')
            ->orderByDesc('pr.tanggal_mulai')->limit(self::JUMLAH_TREN)
            ->get(['pr.kode', DB::raw('count(p.id) as rumah_tercatat'), DB::raw('coalesce(sum(p.nominal_diterima), 0) as total_diterima')])
            ->reverse()->values()
            ->map(fn ($b) => ['kode' => $b->kode, 'rumah_tercatat' => (int) $b->rumah_tercatat, 'total_diterima' => (int) $b->total_diterima]);

        return ApiResponse::data([
            'waktu_server' => WaktuServer::iso(WaktuServer::sekarang()),
            'kas' => SaldoKas::hitung() + [
                'masuk_bulan_ini' => (int) $kasBulanIni->masuk,
                'keluar_bulan_ini' => (int) $kasBulanIni->keluar,
            ],
            // K-38: uang denda terpisah dari kas RT.
            'kas_denda' => SaldoKas::hitung(buku: BukuKas::Denda),
            'periode_berjalan' => $progres,
            'perlu_tindakan' => [
                'tugas_menunggu_verifikasi' => TugasPetugas::query()->where('status', StatusTugas::Diserahkan->value)->count(),
                'absensi_perlu_tinjauan' => AbsensiPetugas::query()->where('status', StatusAbsensi::PerluTinjauan->value)->count(),
                'pencatatan_konflik' => PencatatanJimpitan::query()->where('status_data', StatusData::Konflik->value)->count(),
                'kas_draft' => KasTransaksi::query()->where('status', StatusKas::Draft->value)->count(),
                'denda_belum_dibayar' => DendaPetugas::query()->where('status', StatusDenda::BelumDibayar->value)->count(),
                'total_denda_belum_dibayar' => (int) DendaPetugas::query()->where('status', StatusDenda::BelumDibayar->value)->sum('nominal'),
            ],
            'tren' => $tren,
        ]);
    }
}
