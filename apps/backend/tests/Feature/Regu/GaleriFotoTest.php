<?php

namespace Tests\Feature\Regu;

use App\Modules\Periode\Actions\BuatPeriodeAction;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Regu\Models\SerahanRegu;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Galeri Absen (tambahan Ilham 2026-12-08): daftar arsip foto dokumentasi penyerahan regu
 * untuk Web Admin — hanya serahan yang memiliki foto, bisa disaring per bulan & regu,
 * terbaru lebih dulu, dan wajib login admin.
 */
class GaleriFotoTest extends TestCase
{
    use MembuatDataOperasional;

    private Zona $blokA;

    private Zona $blokB;

    private PeriodeJimpitan $periodeNov;

    private PeriodeJimpitan $periodeDes;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = $this->buatAdmin();
        $this->blokA = Zona::factory()->create(['nama' => 'Blok A', 'urutan' => 1]);
        $this->blokB = Zona::factory()->create(['nama' => 'Blok B', 'urutan' => 2]);
        ['periode' => $this->periodeNov] = app(BuatPeriodeAction::class)(CarbonImmutable::parse('2026-11-21'));
        ['periode' => $this->periodeDes] = app(BuatPeriodeAction::class)(CarbonImmutable::parse('2026-12-05'));
    }

    private function buatSerahan(PeriodeJimpitan $periode, string $tanggal, Zona $zona, ?string $foto, string $namaPenekan = 'Budi'): SerahanRegu
    {
        return SerahanRegu::query()->create([
            'periode_id' => $periode->id,
            'tanggal_tugas' => $tanggal,
            'zona_id' => $zona->id,
            'diserahkan_oleh' => $this->buatPetugas(['nama' => $namaPenekan])->id,
            'jumlah_tugas' => 2,
            'total_tercatat' => 4000,
            'foto_path' => $foto,
        ]);
    }

    public function test_galeri_wajib_login_admin(): void
    {
        $this->getJson('/api/v1/admin/regu/foto-galeri')->assertUnauthorized();
    }

    public function test_hanya_serahan_dengan_foto_yang_terdaftar_terbaru_dulu(): void
    {
        $lama = $this->buatSerahan($this->periodeNov, '2026-11-21', $this->blokA, 'foto-regu/lama.jpg');
        $this->buatSerahan($this->periodeNov, '2026-11-28', $this->blokA, null); // tanpa foto → tidak tampil
        $baru = $this->buatSerahan($this->periodeDes, '2026-12-05', $this->blokB, 'foto-regu/baru.jpg', 'Siti');

        $this->actingAs($this->admin);
        $this->getJson('/api/v1/admin/regu/foto-galeri')->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.id', $baru->id)
            ->assertJsonPath('data.0.tanggal_tugas', '2026-12-05')
            ->assertJsonPath('data.0.regu', 'Blok B')
            ->assertJsonPath('data.0.diserahkan_oleh.nama', 'Siti')
            ->assertJsonPath('data.0.foto_url', url("/api/v1/admin/regu/serahan/{$baru->id}/foto"))
            ->assertJsonPath('data.1.id', $lama->id)
            ->assertJsonPath('data.1.regu', 'Blok A');
    }

    public function test_filter_bulan_dan_regu(): void
    {
        $this->buatSerahan($this->periodeNov, '2026-11-21', $this->blokA, 'foto-regu/a.jpg');
        $this->buatSerahan($this->periodeDes, '2026-12-05', $this->blokA, 'foto-regu/b.jpg');
        $this->buatSerahan($this->periodeDes, '2026-12-05', $this->blokB, 'foto-regu/c.jpg');

        $this->actingAs($this->admin);

        $this->getJson('/api/v1/admin/regu/foto-galeri?bulan=2026-11')->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.tanggal_tugas', '2026-11-21');

        $this->getJson('/api/v1/admin/regu/foto-galeri?bulan=2026-12')->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->getJson("/api/v1/admin/regu/foto-galeri?zona_id={$this->blokB->id}")->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.regu', 'Blok B');

        $this->getJson("/api/v1/admin/regu/foto-galeri?bulan=2026-11&zona_id={$this->blokB->id}")->assertOk()
            ->assertJsonPath('meta.total', 0)
            ->assertJsonPath('data', []);
    }
}
