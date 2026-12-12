<?php

namespace Tests\Feature\Denda;

use App\Modules\Denda\Models\DendaPetugas;
use App\Modules\Jadwal\Actions\BatalkanJadwalAction;
use App\Modules\Jadwal\Actions\BuatJadwalAction;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Kas\Models\KategoriKas;
use App\Modules\Pengaturan\Models\Pengaturan;
use App\Modules\Periode\Actions\BuatPeriodeAction;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Denda tidak hadir (K-37): jadwal Sabtu 21 Nov 2026 tanpa absensi → denda terbit mulai Senin 23 Nov
 * (batas absensi = hari tugas + 1 hari, A-88).
 */
class DendaTest extends TestCase
{
    use MembuatDataOperasional;

    private const SABTU = '2026-11-21';

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-11-21 19:00:00');
        Pengaturan::query()->updateOrCreate(['kunci' => 'denda.berlaku_mulai'], ['nilai' => '2026-11-01']);
    }

    private function proses()
    {
        $this->lupakanAutentikasi();

        return $this->actingAs($this->admin)->postJson('/api/v1/admin/denda/proses')->assertOk();
    }

    public function test_denda_terbit_setelah_batas_absensi_lewat_dan_idempoten(): void
    {
        $budi = $this->buatPetugas(['nama' => 'Budi']);
        $this->siapkanTugas($budi, self::SABTU);

        $this->travelTo(now()->addDay());                       // Minggu (H+1): masih boleh absen
        $this->proses()->assertJsonPath('data.diterbitkan', 0);

        $this->travelTo(now()->addDay());                       // Senin (H+2): terbit
        $this->proses()->assertJsonPath('data.diterbitkan', 1)->assertJsonPath('data.nominal', 10000);
        $this->proses()->assertJsonPath('data.diterbitkan', 0);

        $this->getJson('/api/v1/admin/denda')->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.ringkasan.total_belum_dibayar', 10000)
            ->assertJsonPath('data.0.petugas.nama', 'Budi')
            ->assertJsonPath('data.0.tanggal_tugas', self::SABTU)
            ->assertJsonPath('data.0.status', 'belum_dibayar');
        $this->assertDatabaseHas('audit_log', ['aksi' => 'denda.terbit']);
    }

    public function test_petugas_hadir_atau_jadwal_dibatalkan_tidak_didenda(): void
    {
        // Hadir menurut aturan 2026-12-08: absen masuk DAN menarik minimal 1 rumah.
        $hadir = $this->buatPetugas();
        ['jadwal' => $jadwalHadir, 'tugas' => $tugasHadir] = $this->siapkanTugas($hadir, self::SABTU);
        $headerHadir = $this->loginMobile($hadir);
        $this->absenMasuk($headerHadir, $jadwalHadir);
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();
        $this->push($headerHadir, [$this->itemPencatatan($tugasHadir, $rumah, $qr)]);

        $izin = $this->buatPetugas();
        ['jadwal' => $jadwalIzin] = $this->siapkanTugas($izin, self::SABTU);
        app(BatalkanJadwalAction::class)($jadwalIzin, 'Izin sakit');

        $this->travelTo(now()->addDays(3));
        $this->proses()->assertJsonPath('data.diterbitkan', 0);
    }

    public function test_absen_offline_dihitung_hadir(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas, self::SABTU);
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();
        $this->push($this->loginMobile($petugas), [
            [
                'jenis' => 'absensi', 'id' => (string) Str::uuid(),
                'data' => ['jadwal_id' => $jadwal->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-11-21T18:55:00+07:00'],
            ],
            // Aturan 2026-12-08: absensi (termasuk offline) hanya sah bila ada penarikan.
            $this->itemPencatatan($tugas, $rumah, $qr),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima')
            ->assertJsonPath('data.hasil.1.hasil', 'diterima');

        $this->travelTo(now()->addDays(3));
        $this->proses()->assertJsonPath('data.diterbitkan', 0);
    }

    public function test_tidak_berlaku_mundur_dan_bisa_dinonaktifkan(): void
    {
        $this->siapkanTugas($this->buatPetugas(), self::SABTU);
        $this->travelTo(now()->addDays(3));

        Pengaturan::query()->where('kunci', 'denda.berlaku_mulai')->update(['nilai' => json_encode('2026-11-22')]);
        $this->proses()->assertJsonPath('data.diterbitkan', 0);

        Pengaturan::query()->where('kunci', 'denda.berlaku_mulai')->update(['nilai' => json_encode('2026-11-01')]);
        Pengaturan::query()->updateOrCreate(['kunci' => 'denda.tidak_hadir'], ['nilai' => 0]);
        $this->proses()->assertJsonPath('data.diterbitkan', 0)->assertJsonPath('data.nominal', 0);

        Pengaturan::query()->where('kunci', 'denda.tidak_hadir')->update(['nilai' => json_encode(15000)]);
        $this->proses()->assertJsonPath('data.diterbitkan', 1)->assertJsonPath('data.nominal', 15000);
    }

    public function test_bayar_denda_masuk_kas_dan_tidak_bisa_dua_kali(): void
    {
        $this->siapkanTugas($this->buatPetugas(['nama' => 'Budi']), self::SABTU);
        $this->travelTo(now()->addDays(2));
        $this->proses();
        $denda = DendaPetugas::query()->sole();

        $this->postJson("/api/v1/admin/denda/{$denda->id}/bayar")->assertOk()
            ->assertJsonPath('data.status', 'lunas')
            ->assertJsonPath('data.kas.nomor', 'DM-2026-000001');

        $kas = KasTransaksi::query()->with('kategori')->sole();
        $this->assertSame('Denda petugas', $kas->kategori->nama);
        $this->assertSame('denda', $kas->sumber->value);
        $this->assertSame('denda', $kas->buku->value);
        $this->assertSame(10000, $kas->nominal);

        // K-38: uang denda terpisah dari kas RT.
        $this->getJson('/api/v1/admin/kas/saldo')->assertJsonPath('data.saldo', 0);
        $this->getJson('/api/v1/admin/kas/saldo?buku=denda')->assertJsonPath('data.saldo', 10000);
        $this->getJson('/api/v1/admin/dashboard')->assertJsonPath('data.kas.saldo', 0)->assertJsonPath('data.kas_denda.saldo', 10000);
        $this->getJson('/api/v1/admin/kas?buku=denda')->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.buku', 'denda');
        $this->getJson('/api/v1/admin/laporan/kas?dari=2026-11-01&sampai=2026-11-30&buku=denda')->assertOk()
            ->assertJsonPath('data.judul', 'Laporan Kas Denda Petugas')
            ->assertJsonPath('data.ringkasan.saldo_akhir', 10000);
        $this->getJson('/api/v1/admin/laporan/kas?dari=2026-11-01&sampai=2026-11-30')->assertJsonPath('data.ringkasan.saldo_akhir', 0);

        // Pembalikan tetap di buku yang sama.
        $this->postJson("/api/v1/admin/kas/{$kas->id}/balik", ['alasan' => 'Salah catat'])->assertCreated()
            ->assertJsonPath('data.buku', 'denda')->assertJsonPath('data.nomor', 'DK-2026-000001');
        $this->getJson('/api/v1/admin/kas/saldo?buku=denda')->assertJsonPath('data.saldo', 0);

        $this->assertError($this->postJson("/api/v1/admin/denda/{$denda->id}/bayar"), 409, 'DENDA_SUDAH_DIPROSES');
        $this->assertError($this->postJson("/api/v1/admin/denda/{$denda->id}/bebaskan", ['alasan' => 'x']), 409, 'DENDA_SUDAH_DIPROSES');
    }

    public function test_bebaskan_denda_wajib_alasan(): void
    {
        $this->siapkanTugas($this->buatPetugas(), self::SABTU);
        $this->travelTo(now()->addDays(2));
        $this->proses();
        $denda = DendaPetugas::query()->sole();

        $this->assertError($this->postJson("/api/v1/admin/denda/{$denda->id}/bebaskan"), 422, 'VALIDASI_GAGAL');
        $this->postJson("/api/v1/admin/denda/{$denda->id}/bebaskan", ['alasan' => 'Sakit, ada surat dokter'])->assertOk()
            ->assertJsonPath('data.status', 'dibebaskan')
            ->assertJsonPath('data.alasan_bebas', 'Sakit, ada surat dokter');
        $this->assertSame(0, KasTransaksi::query()->count());
    }

    public function test_petugas_melihat_dendanya_dan_admin_di_dashboard_serta_laporan(): void
    {
        $budi = $this->buatPetugas(['nama' => 'Budi']);
        $this->siapkanTugas($budi, self::SABTU);
        $header = $this->loginMobile($budi);
        $this->travelTo(now()->addDays(2));
        $this->artisan('jimpitan:terbitkan-denda')->assertSuccessful();

        $this->lupakanAutentikasi();
        $this->withHeaders($header)->getJson('/api/v1/mobile/denda')->assertOk()
            ->assertJsonPath('data.total_belum_dibayar', 10000)
            ->assertJsonCount(1, 'data.denda');

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->getJson('/api/v1/admin/dashboard')->assertOk()
            ->assertJsonPath('data.perlu_tindakan.denda_belum_dibayar', 1)
            ->assertJsonPath('data.perlu_tindakan.total_denda_belum_dibayar', 10000);
        $this->getJson('/api/v1/admin/laporan/petugas?dari=2026-11-01&sampai=2026-11-30')->assertOk()
            ->assertJsonPath('data.baris.0.tidak_hadir', 1)
            ->assertJsonPath('data.baris.0.denda', 10000)
            ->assertJsonPath('data.baris.0.denda_belum_dibayar', 10000);
    }

    public function test_pengeluaran_dari_kas_denda_dicatat_di_buku_denda(): void
    {
        $this->actingAs($this->admin = $this->buatAdmin());
        $kategori = KategoriKas::query()->where('nama', 'Konsumsi ronda')->sole();

        $id = $this->postJson('/api/v1/admin/kas', [
            'buku' => 'denda', 'tanggal' => self::SABTU, 'jenis' => 'keluar', 'kategori_id' => $kategori->id,
            'nominal' => 5000, 'keterangan' => 'Kopi ronda dari uang denda',
        ])->assertCreated()->assertJsonPath('data.nomor', 'DK-2026-000001')->json('data.id');
        $this->assertError($this->putJson("/api/v1/admin/kas/{$id}", ['buku' => 'kas_rt']), 422, 'VALIDASI_GAGAL');
    }

    public function test_hp_petugas_menampilkan_rekap_absensi_dan_tunggakan_denda(): void
    {
        $budi = $this->buatPetugas(['nama' => 'Budi']);
        ['jadwal' => $sabtu] = $this->siapkanTugas($budi, self::SABTU);           // akan hadir
        $this->siapkanTugas($budi, '2026-11-16');                                   // Senin lalu: tidak hadir
        $header = $this->loginMobile($budi);
        $this->absenMasuk($header, $sabtu);
        ['periode' => $depan] = app(BuatPeriodeAction::class)(now()->addWeek()->toImmutable());
        app(BuatJadwalAction::class)(['periode_id' => $depan->id, 'petugas_id' => $budi->id, 'tanggal_tugas' => '2026-11-28'], $this->admin);
        $this->proses();

        $this->lupakanAutentikasi();
        $r = $this->withHeaders($header)->getJson('/api/v1/mobile/rekap-saya')->assertOk()
            ->assertJsonPath('data.kehadiran.jumlah_jadwal', 2)
            ->assertJsonPath('data.kehadiran.hadir', 1)
            ->assertJsonPath('data.kehadiran.tidak_hadir', 1)
            ->assertJsonPath('data.kehadiran.akan_datang', 1)
            ->assertJsonPath('data.kehadiran.persen_hadir', 50)
            ->assertJsonPath('data.denda.jumlah_belum_dibayar', 1)
            ->assertJsonPath('data.denda.total_belum_dibayar', 10000)
            ->json('data.riwayat');

        $perTanggal = collect($r)->keyBy('tanggal_tugas');
        $this->assertSame('akan_datang', $perTanggal['2026-11-28']['status']);
        $this->assertSame('hadir', $perTanggal['2026-11-21']['status']);
        $this->assertSame('tidak_hadir', $perTanggal['2026-11-16']['status']);
        $this->assertSame(10000, $perTanggal['2026-11-16']['denda']['nominal']);
        $this->assertNull($perTanggal['2026-11-21']['denda']);
    }

    public function test_nominal_denda_bisa_diubah_lewat_pengaturan(): void
    {
        $this->actingAs($this->admin = $this->buatAdmin());

        $this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [['kunci' => 'denda.tidak_hadir', 'nilai' => 5000]]])->assertOk()
            ->assertJsonFragment(['kunci' => 'denda.tidak_hadir', 'nilai' => 5000]);
        $this->assertError($this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [['kunci' => 'denda.tidak_hadir', 'nilai' => -1]]]), 422, 'VALIDASI_GAGAL');
    }
}
