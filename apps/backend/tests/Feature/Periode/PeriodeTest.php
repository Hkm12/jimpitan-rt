<?php

namespace Tests\Feature\Periode;

use App\Modules\Jadwal\Actions\BatalkanJadwalAction;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Models\Rumah;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class PeriodeTest extends TestCase
{
    use MembuatDataOperasional;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
    }

    public function test_command_membuat_periode_minggu_ini_dan_depan_secara_idempoten(): void
    {
        $this->artisan('jimpitan:buat-periode')->assertSuccessful();
        $this->artisan('jimpitan:buat-periode')->assertSuccessful();

        $this->assertSame(['2026-W47', '2026-W48'], PeriodeJimpitan::query()->orderBy('kode')->pluck('kode')->all());
        $p = PeriodeJimpitan::query()->where('kode', '2026-W47')->sole();
        $this->assertSame('2026-11-16', $p->tanggal_mulai->toDateString()); // Senin
        $this->assertSame('2026-11-22', $p->tanggal_selesai->toDateString()); // Minggu
    }

    public function test_admin_membuat_periode_dari_tanggal_mana_pun_dalam_minggu(): void
    {
        $this->actingAs($this->buatAdmin());

        $this->postJson('/api/v1/admin/periode', ['tanggal' => '2026-12-31'])->assertCreated()
            ->assertJsonPath('data.kode', '2026-W53')
            ->assertJsonPath('data.tanggal_mulai', '2026-12-28');
        $this->postJson('/api/v1/admin/periode', ['tanggal' => '2027-01-03'])->assertOk()->assertJsonPath('data.kode', '2026-W53');
    }

    public function test_periode_tidak_bisa_ditutup_jika_ada_tugas_belum_diverifikasi(): void
    {
        ['jadwal' => $jadwal] = $this->siapkanTugas($this->buatPetugas());
        $this->actingAs($this->admin);

        $this->assertError($this->postJson("/api/v1/admin/periode/{$jadwal->periode_id}/tutup"), 409, 'TUGAS_BELUM_DIVERIFIKASI');

        app(BatalkanJadwalAction::class)($jadwal, 'uji');
        $this->postJson("/api/v1/admin/periode/{$jadwal->periode_id}/tutup")->assertOk()->assertJsonPath('data.status', 'ditutup');
        $this->assertError($this->postJson("/api/v1/admin/periode/{$jadwal->periode_id}/tutup"), 409, 'PERIODE_DITUTUP');
    }

    public function test_daftar_periode_dengan_ringkasan_dan_rumah_belum_dicatat(): void
    {
        $this->actingAs($this->admin = $this->buatAdmin());
        $this->artisan('jimpitan:buat-periode');
        Rumah::factory()->count(3)->create();
        Rumah::factory()->tidakAktif()->create();
        $periode = PeriodeJimpitan::query()->where('kode', '2026-W47')->sole();

        $this->getJson('/api/v1/admin/periode')->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.1.ringkasan.jumlah_tercatat', 0);
        $this->getJson("/api/v1/admin/periode/{$periode->id}/rumah-belum-dicatat")->assertOk()->assertJsonPath('meta.total', 3);
    }
}
