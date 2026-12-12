<?php

namespace Tests\Feature\Laporan;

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
 * Laporan Bulanan Web Admin (2026-12-12): per zona, kolom per Sabtu, petugas yang
 * menarik + jumlah per minggu, hanya pencatatan terverifikasi.
 *
 * November 2026: Wetan GW-01 bayar 2.000 (7 Nov) + 6.000 (14 Nov) = lunas;
 * GW-02 kosong 0 (7 Nov). Tengah GT-01 bayar 2.000 (7 Nov).
 * Belum terverifikasi 21 Nov GW-01 2.000 tidak boleh masuk.
 */
class LaporanBulananTest extends TestCase
{
    use MembuatDataOperasional;

    private Zona $wetan;

    private Zona $tengah;

    /** @var array<string, Rumah> */
    private array $rumah = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-11-21 19:30:00');
        $this->wetan = Zona::factory()->create(['nama' => 'Gang Wetan', 'urutan' => 1]);
        $this->tengah = Zona::factory()->create(['nama' => 'Gang Tengah', 'urutan' => 2]);

        foreach (['GW-01' => $this->wetan, 'GW-02' => $this->wetan, 'GT-01' => $this->tengah] as $kode => $zona) {
            $this->rumah[$kode] = $this->buatRumahDenganQr(['kode_rumah' => $kode, 'zona_id' => $zona->id])['rumah'];
        }

        $rizki = $this->buatPetugas(['nama' => 'Rizki']);
        $rizki->forceFill(['zona_id' => $this->wetan->id])->save();
        $rio = $this->buatPetugas(['nama' => 'Rio']);
        $rio->forceFill(['zona_id' => $this->tengah->id])->save();

        $this->catatMinggu($rizki, '2026-11-07', $this->wetan->id, ['GW-01' => 2000, 'GW-02' => 0], true);
        $this->catatMinggu($rio, '2026-11-07', $this->tengah->id, ['GT-01' => 2000], true);
        $this->catatMinggu($rizki, '2026-11-14', $this->wetan->id, ['GW-01' => 6000], true);
        $this->catatMinggu($rizki, '2026-11-21', $this->wetan->id, ['GW-01' => 2000], false);
    }

    /** @param array<string, int> $bayaran */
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
                'catatan' => $nominal !== 2000 ? 'Nominal tidak rutin' : null,
                'dicatat_at_perangkat' => CarbonImmutable::parse($tanggal.' 19:00:00', 'Asia/Jakarta'),
            ]);
        }
        if ($terverifikasi) {
            $tugas->forceFill(['status' => StatusTugas::Diverifikasi->value])->save();
        }
    }

    private function laporan(): TestResponse
    {
        $this->actingAs($this->admin);

        return $this->getJson('/api/v1/admin/laporan/bulanan?tahun=2026&bulan=11')->assertOk();
    }

    /** @return array<string, mixed> */
    private function blokZona(TestResponse $respons, string $nama): array
    {
        $blok = collect($respons->json('data.zona'))->firstWhere('zona.nama', $nama);
        $this->assertNotNull($blok, "Zona {$nama} tidak ada.");

        return $blok;
    }

    public function test_laporan_bulanan_per_zona_dengan_petugas_dan_jumlah_per_sabtu(): void
    {
        $respons = $this->laporan();
        $respons->assertJsonPath('data.target', 8000);
        $this->assertCount(3, $respons->json('data.minggu'));

        $wetan = $this->blokZona($respons, 'Gang Wetan');
        $this->assertSame(2, $wetan['ringkasan']['total_rumah']);
        $this->assertSame(1, $wetan['ringkasan']['jumlah_lunas']);
        $this->assertSame(16000, $wetan['ringkasan']['target_total']);
        $this->assertSame(8000, $wetan['ringkasan']['terkumpul']);

        // Sabtu pertama: Rizki menarik, terkumpul 2.000, 2 rumah tercatat (termasuk kosong).
        $sabtu1 = $wetan['sabtu'][0];
        $this->assertSame('2026-11-07', $sabtu1['tanggal_sabtu']);
        $this->assertContains('Rizki', $sabtu1['petugas_bertugas']);
        $this->assertContains('Rizki', $sabtu1['petugas_mencatat']);
        $this->assertSame(2000, $sabtu1['total_terkumpul']);
        $this->assertSame(2, $sabtu1['rumah_tercatat']);

        // Sabtu kedua 6.000; Sabtu ketiga belum terverifikasi tidak masuk angka.
        $this->assertSame(6000, $wetan['sabtu'][1]['total_terkumpul']);
        $this->assertSame(0, $wetan['sabtu'][2]['total_terkumpul']);

        $gw01 = collect($wetan['rumah'])->firstWhere('rumah.kode_rumah', 'GW-01');
        $this->assertSame(2000, $gw01['sel'][0]['nominal']);
        $this->assertSame('Rizki', $gw01['sel'][0]['petugas']);
        $this->assertSame(6000, $gw01['sel'][1]['nominal']);
        $this->assertNull($gw01['sel'][2]['nominal']);
        $this->assertTrue($gw01['lunas']);
        $this->assertSame(0, $gw01['kurang']);

        $gw02 = collect($wetan['rumah'])->firstWhere('rumah.kode_rumah', 'GW-02');
        $this->assertSame(0, $gw02['sel'][0]['nominal']);
        $this->assertFalse($gw02['lunas']);
        $this->assertSame(8000, $gw02['kurang']);

        $tengah = $this->blokZona($respons, 'Gang Tengah');
        $this->assertSame(2000, $tengah['sabtu'][0]['total_terkumpul']);
        $this->assertContains('Rio', $tengah['sabtu'][0]['petugas_mencatat']);
    }

    public function test_bulan_tanpa_periode_tetap_menampilkan_rumah(): void
    {
        $this->actingAs($this->admin);
        $respons = $this->getJson('/api/v1/admin/laporan/bulanan?tahun=2026&bulan=12')->assertOk();
        $wetan = $this->blokZona($respons, 'Gang Wetan');
        $this->assertSame(2, $wetan['ringkasan']['total_rumah']);
    }
}
