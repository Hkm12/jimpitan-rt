<?php

namespace Tests\Feature\Laporan;

use App\Modules\Rumah\Models\Rumah;
use Illuminate\Http\UploadedFile;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class LaporanDashboardTest extends TestCase
{
    use MembuatDataOperasional;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
    }

    /** 3 rumah: A terkumpul 2000, B sebagian 1000/2000, C tidak didatangi. Tugas diverifikasi 3000. */
    private function skenario(): array
    {
        $petugas = $this->buatPetugas(['nama' => 'Budi']);
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);
        $this->absenMasuk($header, $jadwal);
        ['rumah' => $a, 'qr' => $qa] = $this->buatRumahDenganQr(['kode_rumah' => 'A-01']);
        ['rumah' => $b, 'qr' => $qb] = $this->buatRumahDenganQr(['kode_rumah' => 'A-02']);
        $this->buatRumahDenganQr(['kode_rumah' => 'A-03']);
        $this->push($header, [
            $this->itemPencatatan($tugas, $a, $qa),
            $this->itemPencatatan($tugas, $b, $qb, ['nominal_diterima' => 1000, 'status' => 'sebagian', 'catatan' => 'Kurang']),
        ]);
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $jadwal->id]);
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson("/api/v1/mobile/tugas/{$tugas->id}/serahkan", ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 2]);
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 3000])->assertOk();

        return [$tugas, $petugas];
    }

    public function test_laporan_jimpitan_per_periode_termasuk_tidak_didatangi(): void
    {
        [$tugas] = $this->skenario();

        $this->getJson("/api/v1/admin/laporan/jimpitan?periode_id={$tugas->periode_id}")->assertOk()
            ->assertJsonPath('data.ringkasan.jumlah_rumah', 3)
            ->assertJsonPath('data.ringkasan.per_status.terkumpul', 1)
            ->assertJsonPath('data.ringkasan.per_status.sebagian', 1)
            ->assertJsonPath('data.ringkasan.per_status.tidak_didatangi', 1)
            ->assertJsonPath('data.ringkasan.total_diterima', 3000)
            ->assertJsonPath('data.ringkasan.total_kekurangan', 1000)
            ->assertJsonPath('data.baris.2.status', 'tidak_didatangi');

        $csv = $this->get("/api/v1/admin/laporan/jimpitan?periode_id={$tugas->periode_id}&format=csv")->assertOk()->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
        $this->assertStringContainsString('A-02;', $csv);
    }

    public function test_laporan_tunggakan_petugas_dan_kas(): void
    {
        $this->skenario();
        $q = '?dari=2026-11-01&sampai=2026-11-30';

        $this->getJson('/api/v1/admin/laporan/tunggakan'.$q)->assertOk()
            ->assertJsonPath('data.ringkasan.jumlah_rumah', 1)
            ->assertJsonPath('data.baris.0.kode_rumah', 'A-02')
            ->assertJsonPath('data.baris.0.total_kekurangan', 1000);

        $this->getJson('/api/v1/admin/laporan/petugas'.$q)->assertOk()
            ->assertJsonPath('data.baris.0.nama', 'Budi')
            ->assertJsonPath('data.baris.0.hadir', 1)
            ->assertJsonPath('data.baris.0.rumah_dicatat', 2)
            ->assertJsonPath('data.baris.0.uang_diterima_admin', 3000)
            ->assertJsonPath('data.baris.0.tugas_diverifikasi', 1);

        $this->getJson('/api/v1/admin/laporan/kas'.$q)->assertOk()
            ->assertJsonPath('data.ringkasan.saldo_awal', 0)
            ->assertJsonPath('data.ringkasan.total_masuk', 3000)
            ->assertJsonPath('data.ringkasan.saldo_akhir', 3000)
            ->assertJsonPath('data.per_kategori.0.kategori', 'Jimpitan');

        $this->assertError($this->getJson('/api/v1/admin/laporan/kas?dari=2026-11-30&sampai=2026-11-01'), 422, 'VALIDASI_GAGAL');
    }

    public function test_dashboard(): void
    {
        $this->skenario();

        $this->getJson('/api/v1/admin/dashboard')->assertOk()
            ->assertJsonPath('data.kas.saldo', 3000)
            ->assertJsonPath('data.kas.masuk_bulan_ini', 3000)
            ->assertJsonPath('data.periode_berjalan.periode.kode', '2026-W47')
            ->assertJsonPath('data.periode_berjalan.rumah_aktif', 3)
            ->assertJsonPath('data.periode_berjalan.rumah_tercatat', 2)
            ->assertJsonPath('data.perlu_tindakan.tugas_menunggu_verifikasi', 0)
            ->assertJsonPath('data.tren.0.kode', '2026-W47');
    }

    public function test_impor_rumah_csv_dengan_pratinjau(): void
    {
        $this->actingAs($this->admin = $this->buatAdmin());
        Rumah::factory()->create(['kode_rumah' => 'A-01']);
        $csv = "\xEF\xBB\xBFkode_rumah;alamat;nama_kepala_keluarga;nominal_default;zona\n"
            ."A-01;Jl. Mawar 1;Lama;2000;Blok A\n"
            ."a-02;Jl. Mawar 2;Pak Budi;3000;Blok A\n"
            ."B-01;Jl. Melati 1;;;Blok B\n";
        $berkas = fn () => UploadedFile::fake()->createWithContent('rumah.csv', $csv);

        $this->post('/api/v1/admin/rumah/impor', ['berkas' => $berkas(), 'pratinjau' => 1], ['Accept' => 'application/json'])->assertOk()
            ->assertJsonPath('data.dibuat', 2)
            ->assertJsonPath('data.dilewati.0.kode_rumah', 'A-01')
            ->assertJsonPath('data.zona_baru', ['Blok A', 'Blok B']);
        $this->assertSame(1, Rumah::query()->count());

        $this->post('/api/v1/admin/rumah/impor', ['berkas' => $berkas()], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.dibuat', 2);
        $this->assertSame(3000, Rumah::query()->where('kode_rumah', 'A-02')->sole()->nominal_default);
        $this->assertSame(2000, Rumah::query()->where('kode_rumah', 'B-01')->sole()->nominal_default);
    }

    public function test_impor_dengan_galat_tidak_menyimpan_apa_pun(): void
    {
        $this->actingAs($this->buatAdmin());
        $csv = "kode_rumah,alamat,nominal_default\nC-01,Jl. A,2000\nC-02,,abc\nC-01,Jl. B,1000\n";

        $this->post('/api/v1/admin/rumah/impor', ['berkas' => UploadedFile::fake()->createWithContent('r.csv', $csv)], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonPath('data.dibuat', 0)
            ->assertJsonPath('data.galat.0.baris', 3)
            ->assertJsonPath('data.galat.1.baris', 4);
        $this->assertSame(0, Rumah::query()->count());
    }

    public function test_label_qr_dan_tandai_dicetak(): void
    {
        $this->actingAs($this->admin = $this->buatAdmin());
        ['qr' => $qr] = $this->buatRumahDenganQr(['kode_rumah' => 'A-01']);
        $this->buatRumahDenganQr(['kode_rumah' => 'A-02']);

        $this->getJson('/api/v1/admin/qr/label?belum_dicetak=1')->assertOk()
            ->assertJsonCount(2, 'data.label')
            ->assertJsonPath('data.label.0.kode_rumah', 'A-01')
            ->assertJsonPath('data.label.0.isi_qr', $qr->isiQr());

        $this->postJson('/api/v1/admin/qr/tandai-dicetak', ['qr_id' => [$qr->id]])->assertOk()->assertJsonPath('data.jumlah', 1);
        $this->getJson('/api/v1/admin/qr/label?belum_dicetak=1')->assertOk()->assertJsonCount(1, 'data.label');
    }
}
