<?php

use App\Modules\Absensi\Http\Controllers\AbsensiController;
use App\Modules\Audit\Http\Controllers\AuditLogController;
use App\Modules\Auth\Http\Controllers\AdminAuthController;
use App\Modules\Dashboard\Http\Controllers\DashboardController;
use App\Modules\Denda\Http\Controllers\DendaController;
use App\Modules\Jadwal\Http\Controllers\JadwalBulananController;
use App\Modules\Jadwal\Http\Controllers\JadwalController;
use App\Modules\Jadwal\Http\Controllers\TugasController;
use App\Modules\Jimpitan\Http\Controllers\LunasBulananController;
use App\Modules\Jimpitan\Http\Controllers\PencatatanController;
use App\Modules\Kas\Http\Controllers\KasController;
use App\Modules\Kas\Http\Controllers\KategoriKasController;
use App\Modules\Laporan\Http\Controllers\LaporanController;
use App\Modules\Pengaturan\Http\Controllers\PengaturanController;
use App\Modules\Pengguna\Http\Controllers\PerangkatController;
use App\Modules\Pengguna\Http\Controllers\PetugasController;
use App\Modules\Pengguna\Http\Controllers\SuperAdminController;
use App\Modules\Periode\Http\Controllers\PeriodeController;
use App\Modules\QrRumah\Http\Controllers\QrRumahController;
use App\Modules\Regu\Http\Controllers\PantauReguController;
use App\Modules\Regu\Http\Controllers\SetoranReguController;
use App\Modules\Rumah\Http\Controllers\RumahController;
use App\Modules\Rumah\Http\Controllers\ZonaController;
use App\Modules\Verifikasi\Http\Controllers\VerifikasiController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Admin — /api/v1/admin/* — hanya Super Admin (K-04)
|--------------------------------------------------------------------------
*/

Route::post('auth/login', [AdminAuthController::class, 'login'])
    ->middleware('throttle:login')->name('auth.login');

Route::middleware(['auth:sanctum', 'peran:super_admin', 'akun.siap'])->group(function () {
    // Rute "auth.*" tetap bisa diakses walau wajib ganti password (A-60).
    Route::post('auth/logout', [AdminAuthController::class, 'logout'])->name('auth.logout');
    Route::get('auth/saya', [AdminAuthController::class, 'saya'])->name('auth.saya');
    Route::put('auth/password', [AdminAuthController::class, 'gantiPassword'])
        ->middleware('throttle:login')->name('auth.password');

    // WA-02 Dashboard
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // WA-05 Super Admin
    Route::apiResource('admin-pengguna', SuperAdminController::class)->parameters(['admin-pengguna' => 'pengguna']);
    Route::post('admin-pengguna/{pengguna}/reset-password', [SuperAdminController::class, 'resetPassword'])->name('admin-pengguna.reset-password');

    // WA-04 Petugas & perangkat
    Route::apiResource('petugas', PetugasController::class)->parameters(['petugas' => 'petugas']);
    Route::post('petugas/{petugas}/reset-password', [PetugasController::class, 'resetPassword'])->name('petugas.reset-password');
    Route::get('petugas/{petugas}/perangkat', [PerangkatController::class, 'index'])->name('petugas.perangkat');
    Route::post('perangkat/{perangkat}/cabut', [PerangkatController::class, 'cabut'])->name('perangkat.cabut');

    // WA-03 Zona & rumah
    Route::apiResource('zona', ZonaController::class)->except('show')->parameters(['zona' => 'zona']);
    Route::post('rumah/impor', [RumahController::class, 'impor'])->name('rumah.impor');
    Route::apiResource('rumah', RumahController::class)->parameters(['rumah' => 'rumah']);
    Route::get('rumah/{rumah}/riwayat-nominal', [RumahController::class, 'riwayatNominal'])->name('rumah.riwayat-nominal');

    // WA-08 QR rumah
    Route::get('rumah/{rumah}/qr', [QrRumahController::class, 'riwayat'])->name('qr.riwayat');
    Route::post('rumah/{rumah}/qr', [QrRumahController::class, 'buat'])->name('qr.buat');
    Route::post('qr/buat-massal', [QrRumahController::class, 'buatMassal'])->name('qr.buat-massal');
    Route::get('qr/label', [QrRumahController::class, 'label'])->name('qr.label');
    Route::post('qr/tandai-dicetak', [QrRumahController::class, 'tandaiDicetak'])->name('qr.tandai-dicetak');
    Route::post('qr/{qr}/cabut', [QrRumahController::class, 'cabut'])->name('qr.cabut');

    // WA-09 Periode jimpitan mingguan
    Route::get('periode', [PeriodeController::class, 'index'])->name('periode.index');
    Route::post('periode', [PeriodeController::class, 'store'])->name('periode.store');
    Route::get('periode/{periode}', [PeriodeController::class, 'show'])->name('periode.show');
    Route::post('periode/{periode}/tutup', [PeriodeController::class, 'tutup'])->name('periode.tutup');
    Route::get('periode/{periode}/rumah-belum-dicatat', [PeriodeController::class, 'rumahBelumDicatat'])->name('periode.rumah-belum-dicatat');

    // WA-06 Jadwal petugas (DELETE = batalkan)
    Route::post('jadwal/salin', [JadwalController::class, 'salin'])->name('jadwal.salin');
    // Wizard "Jadwalkan 1 Bulan" (2026-12-10): grid bulanan + generate massal.
    Route::get('jadwal/bulanan', [JadwalBulananController::class, 'grid'])->name('jadwal.bulanan.grid');
    Route::post('jadwal/bulanan', [JadwalBulananController::class, 'generate'])->name('jadwal.bulanan.generate');
    Route::apiResource('jadwal', JadwalController::class)->parameters(['jadwal' => 'jadwal']);

    // Tugas petugas (verifikasi di Tahap 5)
    Route::get('tugas', [TugasController::class, 'index'])->name('tugas.index');
    Route::get('tugas/{tugas}', [TugasController::class, 'show'])->name('tugas.show');

    // WA-10 Verifikasi hasil tugas
    Route::get('tugas/{tugas}/verifikasi', [VerifikasiController::class, 'riwayat'])->name('tugas.verifikasi.riwayat');
    Route::post('tugas/{tugas}/verifikasi', [VerifikasiController::class, 'verifikasi'])->name('tugas.verifikasi');

    // WA-07 Absensi
    Route::get('absensi', [AbsensiController::class, 'index'])->name('absensi.index');
    Route::post('absensi/{absensi}/konfirmasi', [AbsensiController::class, 'konfirmasi'])->name('absensi.konfirmasi');
    Route::post('absensi/{absensi}/konfirmasi-kehadiran', [AbsensiController::class, 'konfirmasiKehadiran'])->name('absensi.konfirmasi-kehadiran');

    // WA-09 Pencatatan jimpitan
    Route::get('pencatatan', [PencatatanController::class, 'index'])->name('pencatatan.index');
    Route::get('pencatatan/{pencatatan}', [PencatatanController::class, 'show'])->name('pencatatan.show');
    Route::post('pencatatan/{pencatatan}/batalkan', [PencatatanController::class, 'batalkan'])->name('pencatatan.batalkan');
    Route::post('pencatatan/{pencatatan}/selesaikan-konflik', [PencatatanController::class, 'selesaikanKonflik'])->name('pencatatan.selesaikan-konflik');

    // WA-09b Lunas jimpitan bulanan (rutin masuk bulan berjalan, kelebihan tutup tunggakan tertua, sisa kredit)
    Route::get('lunas-bulanan', [LunasBulananController::class, 'index'])->name('lunas-bulanan.index');
    Route::post('lunas-bulanan/{rumah}/verifikasi', [LunasBulananController::class, 'verifikasi'])->name('lunas-bulanan.verifikasi');
    Route::post('lunas-bulanan/{rumah}/pemutihan', [LunasBulananController::class, 'pemutihan'])->name('lunas-bulanan.pemutihan');

    // Regu: pantau penarikan realtime & setoran gabungan (K-34..K-36)
    Route::get('pantau', [PantauReguController::class, 'index'])->name('pantau');
    Route::get('regu/foto-galeri', [PantauReguController::class, 'galeriFoto'])->name('regu.foto-galeri');
    Route::get('regu/serahan/{serahan}/foto', [PantauReguController::class, 'fotoSerahan'])->name('regu.serahan.foto');
    Route::get('setoran-regu', [SetoranReguController::class, 'index'])->name('setoran-regu.index');
    Route::post('setoran-regu', [SetoranReguController::class, 'store'])->name('setoran-regu.store');
    Route::get('setoran-regu/{setoran}', [SetoranReguController::class, 'show'])->name('setoran-regu.show');

    // Denda petugas tidak hadir (K-37)
    Route::get('denda', [DendaController::class, 'index'])->name('denda.index');
    Route::post('denda/proses', [DendaController::class, 'proses'])->name('denda.proses');
    Route::post('denda/{denda}/bayar', [DendaController::class, 'bayar'])->name('denda.bayar');
    Route::post('denda/{denda}/bebaskan', [DendaController::class, 'bebaskan'])->name('denda.bebaskan');

    // WA-11 Kas masuk & keluar
    Route::get('kategori-kas', [KategoriKasController::class, 'index'])->name('kategori-kas.index');
    Route::post('kategori-kas', [KategoriKasController::class, 'store'])->name('kategori-kas.store');
    Route::put('kategori-kas/{kategori}', [KategoriKasController::class, 'update'])->name('kategori-kas.update');
    Route::delete('kategori-kas/{kategori}', [KategoriKasController::class, 'destroy'])->name('kategori-kas.destroy');
    Route::get('kas/saldo', [KasController::class, 'saldo'])->name('kas.saldo');
    Route::apiResource('kas', KasController::class)->parameters(['kas' => 'kas']);
    Route::post('kas/{kas}/verifikasi', [KasController::class, 'verifikasi'])->name('kas.verifikasi');
    Route::post('kas/{kas}/batalkan', [KasController::class, 'batalkan'])->name('kas.batalkan');
    Route::post('kas/{kas}/balik', [KasController::class, 'balik'])->name('kas.balik');
    Route::get('kas/{kas}/lampiran', [KasController::class, 'lampiran'])->name('kas.lampiran');

    // WA-12 Laporan (?format=csv untuk ekspor)
    Route::get('laporan/bulanan', [LaporanController::class, 'bulanan'])->name('laporan.bulanan');
    Route::get('laporan/jimpitan', [LaporanController::class, 'jimpitan'])->name('laporan.jimpitan');
    Route::get('laporan/tunggakan', [LaporanController::class, 'tunggakan'])->name('laporan.tunggakan');
    Route::get('laporan/petugas', [LaporanController::class, 'petugas'])->name('laporan.petugas');
    Route::get('laporan/kas', [LaporanController::class, 'kas'])->name('laporan.kas');

    // WA-13 Pengaturan & audit log
    Route::get('pengaturan', [PengaturanController::class, 'index'])->name('pengaturan.index');
    Route::put('pengaturan', [PengaturanController::class, 'update'])->name('pengaturan.update');
    Route::get('audit-log', [AuditLogController::class, 'index'])->name('audit-log.index');
});
