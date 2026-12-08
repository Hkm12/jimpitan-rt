<?php

namespace Tests\Feature\Regu;

use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Zona Saya (desain 2026-12-08): posisi bulanan rumah di zona regu sendiri, HANYA dari
 * pencatatan yang tugasnya sudah diverifikasi Admin/bendahara. Skenario: November 2026,
 * target Rp8.000. Budi (Blok A: A-01..A-03) dan Andi (Blok B: B-01).
 *
 * Riwayat terverifikasi Budi:
 * - Sabtu 07 Nov: A-01 Rp2.000, A-02 Rp2.000 (tugas diverifikasi)
 * - Sabtu 14 Nov: A-01 Rp2.000, A-02 Rp2.000, A-03 Rp8.000 (tugas diverifikasi)
 * - Sabtu 21 Nov: A-01 Rp2.000 (tugas MASIH berlangsung — belum masuk angka resmi)
 */
class ZonaSayaTest extends TestCase
{
    use MembuatDataOperasional;

    private Zona $blokA;

    private Zona $blokB;

    /** @var array<string, Rumah> */
    private array $rumah = [];

    private Petugas $budi;

    private Petugas $andi;

    /** @var array<string, string> */
    private array $headerBudi;

    /** @var array<string, string> */
    private array $headerAndi;

    private TugasPetugas $tugasBudi21;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-11-21 19:30:00');
        $this->blokA = Zona::factory()->create(['nama' => 'Blok A', 'urutan' => 1]);
        $this->blokB = Zona::factory()->create(['nama' => 'Blok B', 'urutan' => 2]);

        foreach (['A-01' => $this->blokA, 'A-02' => $this->blokA, 'A-03' => $this->blokA, 'B-01' => $this->blokB] as $kode => $zona) {
            $this->rumah[$kode] = $this->buatRumahDenganQr(['kode_rumah' => $kode, 'zona_id' => $zona->id])['rumah'];
        }

        $this->budi = $this->buatPetugas(['nama' => 'Budi']);
        $this->andi = $this->buatPetugas(['nama' => 'Andi']);
        $this->headerBudi = $this->loginMobile($this->budi, 'hp-budi');
        $this->headerAndi = $this->loginMobile($this->andi, 'hp-andi');

        // Dua minggu terverifikasi penuh.
        $this->catatMinggu($this->budi, '2026-11-07', $this->blokA->id, ['A-01' => 2000, 'A-02' => 2000], terverifikasi: true);
        $this->catatMinggu($this->budi, '2026-11-14', $this->blokA->id, ['A-01' => 2000, 'A-02' => 2000, 'A-03' => 8000], terverifikasi: true);
        // Minggu berjalan: tercatat tetapi belum diverifikasi.
        $this->tugasBudi21 = $this->catatMinggu($this->budi, '2026-11-21', $this->blokA->id, ['A-01' => 2000], terverifikasi: false);
        // Andi punya tugas di Blok B (agar zonanya terdeteksi), tanpa penarikan.
        $this->siapkanTugas($this->andi, '2026-11-21', $this->blokB->id);
    }

    /** @param array<string, int> $bayaran kode rumah => nominal diterima */
    private function catatMinggu(Petugas $petugas, string $tanggal, string $zonaId, array $bayaran, bool $terverifikasi): TugasPetugas
    {
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas, $tanggal, $zonaId);
        foreach ($bayaran as $kode => $nominal) {
            $rumah = $this->rumah[$kode];
            $qr = QrRumah::query()->where('rumah_id', $rumah->id)->first();
            PencatatanJimpitan::create([
                'id' => (string) Str::uuid(),
                'periode_id' => $jadwal->periode_id,
                'rumah_id' => $rumah->id,
                'tugas_id' => $tugas->id,
                'petugas_id' => $petugas->id,
                'nominal_tagihan' => 2000,
                'nominal_diterima' => $nominal,
                'status' => $nominal > 0 ? 'terkumpul' : 'belum_bayar',
                'metode_input' => 'scan_qr',
                'qr_rumah_id' => $qr?->id,
                'catatan' => $nominal !== 2000 ? 'Bayar lebih untuk lunas' : null,
                'dicatat_at_perangkat' => CarbonImmutable::parse($tanggal.' 19:00:00', 'Asia/Jakarta'),
            ]);
        }
        if ($terverifikasi) {
            $tugas->forceFill(['status' => StatusTugas::Diverifikasi->value])->save();
        }

        return $tugas;
    }

    private function zonaSaya(array $header): TestResponse
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($header)->getJson('/api/v1/mobile/zona-saya')->assertOk();
    }

    private function rincian(array $header, Rumah $rumah): TestResponse
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($header)->getJson("/api/v1/mobile/zona-saya/rumah/{$rumah->id}");
    }

    /** @return array<string, mixed> */
    private function baris(TestResponse $respons, string $kode): array
    {
        $baris = collect($respons->json('data.rumah'))->firstWhere('rumah.kode_rumah', $kode);
        $this->assertNotNull($baris, "Rumah {$kode} tidak ada di Zona Saya.");

        return $baris;
    }

    public function test_daftar_hanya_rumah_zona_sendiri_dengan_posisi_terverifikasi(): void
    {
        $respons = $this->zonaSaya($this->headerBudi)
            ->assertJsonPath('data.zona.nama', 'Blok A')
            ->assertJsonPath('data.tahun', 2026)
            ->assertJsonPath('data.bulan', 11)
            ->assertJsonPath('data.target', 8000)
            ->assertJsonPath('data.ringkasan.total_rumah', 3)
            ->assertJsonPath('data.ringkasan.jumlah_lunas', 1)
            ->assertJsonPath('data.ringkasan.total_terkumpul', 16000);

        // A-01: resmi 4.000 (minggu 21 Nov belum terverifikasi → tidak dihitung).
        $a01 = $this->baris($respons, 'A-01');
        $this->assertSame(4000, $a01['terbayar_bulan_ini']);
        $this->assertSame(4000, $a01['total']);
        $this->assertSame(4000, $a01['kurang']);
        $this->assertFalse($a01['lunas']);
        $this->assertSame('belum_lunas', $a01['status']);

        // A-03: sekali bayar 8.000 terverifikasi → LUNAS.
        $a03 = $this->baris($respons, 'A-03');
        $this->assertSame(8000, $a03['total']);
        $this->assertSame(0, $a03['kurang']);
        $this->assertTrue($a03['lunas']);
        $this->assertSame('mencapai_target', $a03['status']);

        // Rumah zona lain tidak pernah muncul.
        $this->assertSame(['A-01', 'A-02', 'A-03'], collect($respons->json('data.rumah'))->pluck('rumah.kode_rumah')->all());
    }

    public function test_petugas_zona_lain_hanya_melihat_zonanya(): void
    {
        $respons = $this->zonaSaya($this->headerAndi)
            ->assertJsonPath('data.zona.nama', 'Blok B')
            ->assertJsonPath('data.ringkasan.total_rumah', 1)
            ->assertJsonPath('data.ringkasan.jumlah_lunas', 0)
            ->assertJsonPath('data.ringkasan.total_terkumpul', 0);

        $this->assertSame(['B-01'], collect($respons->json('data.rumah'))->pluck('rumah.kode_rumah')->all());
    }

    public function test_data_resmi_sampai_adalah_penarikan_terverifikasi_terakhir(): void
    {
        $this->zonaSaya($this->headerBudi)->assertJsonPath('data.data_resmi_sampai', '2026-11-14');

        // Setelah tugas 21 Nov diverifikasi Admin, penarikan malam itu masuk angka resmi.
        $this->tugasBudi21->forceFill(['status' => StatusTugas::Diverifikasi->value])->save();

        $respons = $this->zonaSaya($this->headerBudi)
            ->assertJsonPath('data.data_resmi_sampai', '2026-11-21')
            ->assertJsonPath('data.ringkasan.total_terkumpul', 18000);
        $this->assertSame(6000, $this->baris($respons, 'A-01')['terbayar_bulan_ini']);
    }

    public function test_rincian_rumah_memuat_riwayat_mingguan_terverifikasi_saja(): void
    {
        $respons = $this->rincian($this->headerBudi, $this->rumah['A-01'])->assertOk()
            ->assertJsonPath('data.rumah.kode_rumah', 'A-01')
            ->assertJsonPath('data.total', 4000)
            ->assertJsonPath('data.kurang', 4000)
            ->assertJsonPath('data.lunas', false)
            ->assertJsonPath('data.data_resmi_sampai', '2026-11-14');

        $riwayat = $respons->json('data.riwayat');
        // Hanya 2 minggu terverifikasi; minggu 21 Nov (belum diverifikasi) tidak tampil.
        $this->assertCount(2, $riwayat);
        $this->assertSame('2026-11-07', $riwayat[0]['tanggal_tugas']);
        $this->assertSame(2000, $riwayat[0]['nominal_diterima']);
        $this->assertSame('Budi', $riwayat[0]['petugas']['nama']);
        $this->assertSame('2026-11-14', $riwayat[1]['tanggal_tugas']);
    }

    public function test_rincian_rumah_zona_lain_ditolak_404(): void
    {
        $this->assertError($this->rincian($this->headerBudi, $this->rumah['B-01']), 404, 'TIDAK_DITEMUKAN');
        $this->assertError($this->rincian($this->headerAndi, $this->rumah['A-01']), 404, 'TIDAK_DITEMUKAN');
    }

    public function test_pencatatan_konflik_dan_dibatalkan_tidak_masuk_angka_resmi(): void
    {
        // Catatan konflik & dibatalkan pada tugas terverifikasi tidak boleh menggelembungkan posisi.
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($this->budi, '2026-11-28', $this->blokA->id);
        $rumah = $this->rumah['A-02'];
        foreach (['konflik', 'dibatalkan'] as $statusData) {
            PencatatanJimpitan::create([
                'id' => (string) Str::uuid(),
                'periode_id' => $jadwal->periode_id,
                'rumah_id' => $rumah->id,
                'tugas_id' => $tugas->id,
                'petugas_id' => $this->budi->id,
                'nominal_tagihan' => 2000,
                'nominal_diterima' => 5000,
                'status' => 'terkumpul',
                'metode_input' => 'manual',
                'catatan' => 'Uji status data',
                'dicatat_at_perangkat' => CarbonImmutable::parse('2026-11-28 19:00:00', 'Asia/Jakarta'),
                'status_data' => $statusData,
                ...($statusData === 'dibatalkan' ? [
                    'dibatalkan_oleh' => ($this->admin ??= $this->buatAdmin())->id,
                    'dibatalkan_at' => CarbonImmutable::parse('2026-11-28 20:00:00', 'Asia/Jakarta'),
                    'alasan_batal' => 'Uji status data',
                    'dibatalkan_via' => 'admin',
                ] : []),
            ]);
        }
        $tugas->forceFill(['status' => StatusTugas::Diverifikasi->value])->save();

        $respons = $this->zonaSaya($this->headerBudi);
        // A-02 tetap 4.000 resmi (dua catatan bermasalah di atas diabaikan).
        $this->assertSame(4000, $this->baris($respons, 'A-02')['total']);
    }

    public function test_petugas_tanpa_tugas_mendapat_zona_kosong(): void
    {
        $citra = $this->buatPetugas(['nama' => 'Citra']);
        $header = $this->loginMobile($citra, 'hp-citra');

        $this->zonaSaya($header)
            ->assertJsonPath('data.zona', null)
            ->assertJsonPath('data.rumah', [])
            ->assertJsonPath('data.data_resmi_sampai', null);
    }
}
