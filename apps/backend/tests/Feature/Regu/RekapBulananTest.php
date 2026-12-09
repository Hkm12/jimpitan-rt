<?php

namespace Tests\Feature\Regu;

use App\Modules\Jadwal\Enums\StatusTugas;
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
 * Rekap Bulanan (Kunci Zona Permanen, 2026-12-09): tabel posisi bulanan SEMUA zona,
 * hanya-baca, angka resmi yang sama dengan Zona Saya (hanya pencatatan terverifikasi).
 * Skenario sama dengan ZonaSayaTest: November 2026, target Rp8.000.
 * Blok A sengaja ber-urutan LEBIH BESAR dari Blok B untuk membuktikan zona petugas
 * tetap tampil pertama bukan karena urutan zona.
 *
 * Terverifikasi: 07 Nov (A-01 2.000, A-02 2.000, B-01 2.000), 14 Nov (A-01 2.000,
 * A-02 2.000, A-03 8.000). Belum terverifikasi: 21 Nov (A-01 2.000) — tidak boleh
 * masuk sel maupun total.
 */
class RekapBulananTest extends TestCase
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

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-11-21 19:30:00');
        $this->blokA = Zona::factory()->create(['nama' => 'Blok A', 'urutan' => 2]);
        $this->blokB = Zona::factory()->create(['nama' => 'Blok B', 'urutan' => 1]);

        foreach (['A-01' => $this->blokA, 'A-02' => $this->blokA, 'A-03' => $this->blokA, 'B-01' => $this->blokB] as $kode => $zona) {
            $this->rumah[$kode] = $this->buatRumahDenganQr(['kode_rumah' => $kode, 'zona_id' => $zona->id])['rumah'];
        }

        $this->budi = $this->buatPetugas(['nama' => 'Budi']);
        $this->budi->forceFill(['zona_id' => $this->blokA->id])->save();
        $this->andi = $this->buatPetugas(['nama' => 'Andi']);
        $this->andi->forceFill(['zona_id' => $this->blokB->id])->save();
        $this->headerBudi = $this->loginMobile($this->budi, 'hp-budi');

        $this->catatMinggu($this->budi, '2026-11-07', $this->blokA->id, ['A-01' => 2000, 'A-02' => 2000], terverifikasi: true);
        $this->catatMinggu($this->andi, '2026-11-07', $this->blokB->id, ['B-01' => 2000], terverifikasi: true);
        $this->catatMinggu($this->budi, '2026-11-14', $this->blokA->id, ['A-01' => 2000, 'A-02' => 2000, 'A-03' => 8000], terverifikasi: true);
        $this->catatMinggu($this->budi, '2026-11-21', $this->blokA->id, ['A-01' => 2000], terverifikasi: false);
    }

    /** @param array<string, int> $bayaran kode rumah => nominal diterima */
    private function catatMinggu(Petugas $petugas, string $tanggal, string $zonaId, array $bayaran, bool $terverifikasi): void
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
    }

    private function rekap(array $header): TestResponse
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($header)->getJson('/api/v1/mobile/rekap-bulanan')->assertOk();
    }

    /** @return array<string, mixed> blok zona dari respons rekap */
    private function blokZona(TestResponse $respons, string $namaZona): array
    {
        $blok = collect($respons->json('data.zona'))->firstWhere('zona.nama', $namaZona);
        $this->assertNotNull($blok, "Zona {$namaZona} tidak ada di Rekap Bulanan.");

        return $blok;
    }

    /** @return array<string, mixed> baris rumah dari satu blok zona */
    private function baris(array $blok, string $kode): array
    {
        $baris = collect($blok['rumah'])->firstWhere('rumah.kode_rumah', $kode);
        $this->assertNotNull($baris, "Rumah {$kode} tidak ada di blok zona.");

        return $baris;
    }

    public function test_semua_zona_tampil_dan_zona_petugas_pertama(): void
    {
        $respons = $this->rekap($this->headerBudi)
            ->assertJsonPath('data.tahun', 2026)
            ->assertJsonPath('data.bulan', 11)
            ->assertJsonPath('data.target', 8000)
            ->assertJsonPath('data.zona_saya_id', $this->blokA->id)
            // Maksimum data resmi semua zona: Blok A sampai 14 Nov, Blok B sampai 07 Nov.
            ->assertJsonPath('data.data_resmi_sampai', '2026-11-14');

        // Zona petugas (Blok A, urutan 2) tetap pertama, mengalahkan urutan Blok B (1).
        $this->assertSame(
            ['Blok A', 'Blok B'],
            collect($respons->json('data.zona'))->pluck('zona.nama')->all(),
        );

        // Minggu: periode Senin 02, 09, 16 Nov; Sabtu = Senin + 5 hari.
        $minggu = $respons->json('data.minggu');
        $this->assertCount(3, $minggu);
        $this->assertSame('Mg 1', $minggu[0]['label']);
        $this->assertSame('2026-11-02', $minggu[0]['tanggal_mulai']);
        $this->assertSame('2026-11-07', $minggu[0]['tanggal_sabtu']);
        $this->assertSame('Mg 3', $minggu[2]['label']);
        $this->assertSame('2026-11-21', $minggu[2]['tanggal_sabtu']);

        $blokA = $this->blokZona($respons, 'Blok A');
        $this->assertSame('2026-11-14', $blokA['data_resmi_sampai']);
        $this->assertSame(['total_rumah' => 3, 'jumlah_lunas' => 1], $blokA['ringkasan']);

        $blokB = $this->blokZona($respons, 'Blok B');
        $this->assertSame('2026-11-07', $blokB['data_resmi_sampai']);
        $this->assertSame(['total_rumah' => 1, 'jumlah_lunas' => 0], $blokB['ringkasan']);
    }

    public function test_sel_dan_total_hanya_dari_pencatatan_terverifikasi(): void
    {
        $respons = $this->rekap($this->headerBudi);
        $mingguIds = collect($respons->json('data.minggu'))->pluck('periode_id')->all();

        $a01 = $this->baris($this->blokZona($respons, 'Blok A'), 'A-01');
        // Sel sejajar minggu: 07 Nov 2.000, 14 Nov 2.000, 21 Nov null (belum terverifikasi).
        $this->assertSame($mingguIds, collect($a01['sel'])->pluck('periode_id')->all());
        $this->assertSame([2000, 2000, null], collect($a01['sel'])->pluck('nominal')->all());
        $this->assertSame(4000, $a01['terbayar_bulan_ini']);
        $this->assertSame(4000, $a01['total']);
        $this->assertSame(4000, $a01['kurang']);
        $this->assertFalse($a01['lunas']);
        $this->assertSame('belum_lunas', $a01['status']);

        $a03 = $this->baris($this->blokZona($respons, 'Blok A'), 'A-03');
        $this->assertSame([null, 8000, null], collect($a03['sel'])->pluck('nominal')->all());
        $this->assertTrue($a03['lunas']);
        $this->assertSame(0, $a03['kurang']);

        $b01 = $this->baris($this->blokZona($respons, 'Blok B'), 'B-01');
        $this->assertSame([2000, null, null], collect($b01['sel'])->pluck('nominal')->all());
        $this->assertSame(2000, $b01['total']);
    }

    public function test_angka_rumah_zona_sendiri_sama_dengan_zona_saya(): void
    {
        $rekap = $this->rekap($this->headerBudi);

        $this->lupakanAutentikasi();
        $zonaSaya = $this->withHeaders($this->headerBudi)->getJson('/api/v1/mobile/zona-saya')->assertOk();

        foreach (['A-01', 'A-02', 'A-03'] as $kode) {
            $dariRekap = $this->baris($this->blokZona($rekap, 'Blok A'), $kode);
            $dariZonaSaya = collect($zonaSaya->json('data.rumah'))->firstWhere('rumah.kode_rumah', $kode);
            $this->assertNotNull($dariZonaSaya);
            foreach (['saldo_awal', 'terbayar_bulan_ini', 'total', 'kurang', 'lunas', 'status'] as $kolom) {
                $this->assertSame($dariZonaSaya[$kolom], $dariRekap[$kolom], "Rumah {$kode} kolom {$kolom} berbeda dari Zona Saya.");
            }
        }
    }

    public function test_rincian_rumah_lintas_zona_bisa_dibuka_tetapi_zona_saya_tetap_404(): void
    {
        $this->lupakanAutentikasi();
        $respons = $this->withHeaders($this->headerBudi)
            ->getJson("/api/v1/mobile/rekap-bulanan/rumah/{$this->rumah['B-01']->id}")
            ->assertOk()
            ->assertJsonPath('data.rumah.kode_rumah', 'B-01')
            ->assertJsonPath('data.total', 2000)
            ->assertJsonPath('data.kurang', 6000)
            ->assertJsonPath('data.lunas', false)
            ->assertJsonPath('data.data_resmi_sampai', '2026-11-07');

        $riwayat = $respons->json('data.riwayat');
        $this->assertCount(1, $riwayat);
        $this->assertSame('Andi', $riwayat[0]['petugas']['nama']);
        $this->assertSame(2000, $riwayat[0]['nominal_diterima']);

        // Endpoint Zona Saya lama TIDAK berubah: rumah zona lain tetap 404 di sana.
        $this->lupakanAutentikasi();
        $this->assertError(
            $this->withHeaders($this->headerBudi)->getJson("/api/v1/mobile/zona-saya/rumah/{$this->rumah['B-01']->id}"),
            404,
            'TIDAK_DITEMUKAN',
        );
    }
}
