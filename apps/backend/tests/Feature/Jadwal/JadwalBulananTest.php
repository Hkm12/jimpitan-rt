<?php

namespace Tests\Feature\Jadwal;

use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Notifikasi\Contracts\PengirimPush;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Actions\BuatPeriodeAction;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Tests\Concerns\MembuatDataOperasional;
use Tests\Feature\Notifikasi\PengirimPushPalsu;
use Tests\TestCase;

/**
 * Wizard "Jadwalkan 1 Bulan" (desain 2026-12-10). Waktu dibekukan Rabu 2 Des 2026:
 * Sabtu Desember 2026 = 5, 12, 19, 26 — semuanya sesudah hari ini.
 */
class JadwalBulananTest extends TestCase
{
    use MembuatDataOperasional;

    private Zona $wetan;

    private Zona $tengah;

    private Zona $kulon;

    private Petugas $hakim;

    private Petugas $raka;

    private Petugas $erlangga;

    private PengirimPushPalsu $push;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-12-02 09:00:00');
        $this->actingAs($this->admin = $this->buatAdmin());

        $this->push = new PengirimPushPalsu;
        $this->app->instance(PengirimPush::class, $this->push);

        $this->wetan = Zona::factory()->create(['nama' => 'Gang Wetan', 'urutan' => 1]);
        $this->tengah = Zona::factory()->create(['nama' => 'Gang Tengah', 'urutan' => 2]);
        $this->kulon = Zona::factory()->create(['nama' => 'Gang Kulon', 'urutan' => 3]);

        $this->hakim = $this->petugasZona('Hakim', $this->wetan);
        $this->raka = $this->petugasZona('Raka', $this->wetan);
        $this->erlangga = $this->petugasZona('Erlangga', $this->tengah);
        $this->wetan->forceFill(['ketua_petugas_id' => $this->hakim->id])->save();
    }

    private function petugasZona(string $nama, Zona $zona): Petugas
    {
        $p = $this->buatPetugas(['nama' => $nama]);
        $p->forceFill(['zona_id' => $zona->id])->save();

        return $p;
    }

    private function generate(array $pilihan, string $bulan = '2026-12')
    {
        return $this->postJson('/api/v1/admin/jadwal/bulanan', [
            'bulan' => $bulan,
            'jam_mulai' => '19:30',
            'jam_selesai' => '22:00',
            'pilihan' => $pilihan,
        ]);
    }

    private function sel(string $tanggal, Zona $zona, array $petugas): array
    {
        return ['tanggal' => $tanggal, 'zona_id' => $zona->id, 'petugas_ids' => array_map(fn (Petugas $p) => $p->id, $petugas)];
    }

    public function test_grid_menampilkan_sabtu_pool_ketua_dan_sabtu_sebelumnya(): void
    {
        $r = $this->getJson('/api/v1/admin/jadwal/bulanan?bulan=2026-12')->assertOk();

        $r->assertJsonPath('data.bulan', '2026-12')
            ->assertJsonCount(4, 'data.sabtu')
            ->assertJsonPath('data.sabtu.0.tanggal', '2026-12-05')
            ->assertJsonPath('data.sabtu.0.sudah_lewat', false)
            ->assertJsonPath('data.sabtu_sebelumnya.tanggal', '2026-11-28')
            ->assertJsonPath('data.zona.0.nama', 'Gang Wetan')
            ->assertJsonPath('data.zona.2.pool', []);

        $pool = collect($r->json('data.zona.0.pool'))->keyBy('nama');
        $this->assertCount(2, $pool);
        $this->assertTrue($pool['Hakim']['ketua']);
        $this->assertFalse($pool['Raka']['ketua']);
    }

    public function test_grid_dan_generate_bulan_lampau_ditolak(): void
    {
        $this->assertError($this->getJson('/api/v1/admin/jadwal/bulanan?bulan=2026-11'), 422, 'VALIDASI_GAGAL');
        $this->assertError($this->generate([], '2026-11'), 422, 'VALIDASI_GAGAL');
    }

    public function test_generate_membuat_periode_jadwal_dan_tugas_tanpa_push(): void
    {
        // Petugas punya perangkat + token FCM: bila wizard mengirim push, palsu ini menangkapnya.
        $header = $this->loginMobile($this->hakim, 'hp-hakim');
        $this->withHeaders($header)->postJson('/api/v1/mobile/notifikasi/token', ['fcm_token' => 'token-hakim'])->assertOk();
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        $r = $this->generate([
            $this->sel('2026-12-05', $this->wetan, [$this->hakim, $this->raka]),
            $this->sel('2026-12-05', $this->tengah, [$this->erlangga]),
            $this->sel('2026-12-12', $this->wetan, [$this->hakim]),
        ])->assertOk()
            ->assertJsonPath('data.periode_baru', 2)
            ->assertJsonPath('data.periode_dipakai_ulang', 0)
            ->assertJsonCount(4, 'data.dibuat')
            ->assertJsonCount(0, 'data.dilewati');

        $this->assertSame(4, JadwalPetugas::query()->count());
        $this->assertSame(4, TugasPetugas::query()->count());
        $jadwal = JadwalPetugas::query()->whereDate('tanggal_tugas', '2026-12-05')
            ->where('petugas_id', $this->hakim->id)->sole();
        $this->assertSame('19:30', substr((string) $jadwal->jam_mulai, 0, 5));
        $this->assertSame($this->wetan->id, $jadwal->zona_id);
        $this->assertSame('2026-W49', $jadwal->periode->kode);

        // Keputusan Ilham: wizard TIDAK mengirim push apa pun.
        $this->assertSame([], $this->push->panggilan);
    }

    public function test_generate_idempoten_dan_tidak_menimpa_yang_sudah_terjadwal(): void
    {
        $pilihan = [$this->sel('2026-12-05', $this->wetan, [$this->hakim])];
        $this->generate($pilihan)->assertOk()->assertJsonCount(1, 'data.dibuat');

        $r = $this->generate($pilihan)->assertOk()
            ->assertJsonCount(0, 'data.dibuat')
            ->assertJsonCount(1, 'data.dilewati');
        $this->assertSame('VALIDASI_GAGAL', $r->json('data.dilewati.0.kode'));
        $this->assertSame(1, JadwalPetugas::query()->count());
    }

    public function test_generate_petugas_lintas_zona_dilewati_bukan_digagalkan(): void
    {
        $r = $this->generate([
            $this->sel('2026-12-05', $this->tengah, [$this->hakim]), // Hakim pool Wetan, dikirim ke kolom Tengah
            $this->sel('2026-12-05', $this->tengah, [$this->erlangga]),
        ])->assertOk()
            ->assertJsonCount(1, 'data.dibuat')
            ->assertJsonCount(1, 'data.dilewati')
            ->assertJsonPath('data.dilewati.0.kode', 'BUKAN_POOL_ZONA');

        $this->assertSame($this->tengah->id, JadwalPetugas::query()->sole()->zona_id);
    }

    public function test_sabtu_kosong_tidak_membuat_periode(): void
    {
        $this->generate([
            $this->sel('2026-12-05', $this->wetan, [$this->hakim]),
            $this->sel('2026-12-19', $this->wetan, []), // libur
        ])->assertOk()->assertJsonPath('data.periode_baru', 1);

        $this->assertSame(1, PeriodeJimpitan::query()->count());
        $this->assertSame(0, JadwalPetugas::query()->whereDate('tanggal_tugas', '2026-12-19')->count());
    }

    public function test_periode_ditutup_sabtu_itu_dilewati_sabtu_lain_tetap_dibuat(): void
    {
        ['periode' => $periode5] = app(BuatPeriodeAction::class)(CarbonImmutable::parse('2026-12-05'));
        $periode5->forceFill(['status' => 'ditutup', 'ditutup_oleh' => $this->admin->id, 'ditutup_at' => now()])->save();

        $r = $this->generate([
            $this->sel('2026-12-05', $this->wetan, [$this->hakim]),
            $this->sel('2026-12-12', $this->wetan, [$this->hakim]),
        ])->assertOk()
            ->assertJsonCount(1, 'data.dibuat')
            ->assertJsonCount(1, 'data.dilewati')
            ->assertJsonPath('data.dilewati.0.kode', 'PERIODE_DITUTUP')
            ->assertJsonPath('data.dibuat.0.tanggal', '2026-12-12');
    }

    public function test_bulan_lima_sabtu_dan_sabtu_tanggal_satu_memakai_periode_minggu_senin_bulan_lalu(): void
    {
        $this->bekukanWaktu('2026-07-29 09:00:00');

        $this->getJson('/api/v1/admin/jadwal/bulanan?bulan=2026-08')->assertOk()
            ->assertJsonCount(5, 'data.sabtu')
            ->assertJsonPath('data.sabtu.0.tanggal', '2026-08-01');

        $this->generate([$this->sel('2026-08-01', $this->wetan, [$this->hakim])], '2026-08')
            ->assertOk()->assertJsonCount(1, 'data.dibuat');

        $jadwal = JadwalPetugas::query()->sole();
        $this->assertSame('2026-08-01', $jadwal->tanggal_tugas->toDateString());
        $this->assertSame('2026-W31', $jadwal->periode->kode); // Seninnya 27 Juli 2026
    }

    public function test_grid_menandai_sel_yang_sudah_terjadwal(): void
    {
        $this->generate([$this->sel('2026-12-05', $this->wetan, [$this->hakim])])->assertOk();

        $r = $this->getJson('/api/v1/admin/jadwal/bulanan?bulan=2026-12')->assertOk();
        $terjadwal = $r->json('data.sabtu.0.terjadwal');
        $this->assertSame($this->hakim->id, $terjadwal[$this->wetan->id][0]['petugas_id']);
        $this->assertSame('2026-W49', $r->json('data.sabtu.0.periode.kode'));
    }
}
