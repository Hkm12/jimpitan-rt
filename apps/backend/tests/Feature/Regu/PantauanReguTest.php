<?php

namespace Tests\Feature\Regu;

use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Pantauan ketua zona (Kunci Zona Permanen, 2026-12-09): ketua zona membaca Rekap Regu
 * live zonanya sendiri — termasuk malam ia tidak terjadwal — hanya-baca. Bukan ketua →
 * 404; malam zona lain → 404. Tidak ada metode tulis yang dibuka (hanya GET diuji).
 */
class PantauanReguTest extends TestCase
{
    use MembuatDataOperasional;

    private Zona $wetan;

    private Zona $kulon;

    private Petugas $ketuaWetan;

    private Petugas $ketuaKulon;

    private Petugas $biasa;

    /** @var array<string, string> */
    private array $headerKetuaWetan;

    /** @var array<string, string> */
    private array $headerKetuaKulon;

    /** @var array<string, string> */
    private array $headerBiasa;

    private TugasPetugas $tugasBiasa;

    private Rumah $rumahWetan;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
        $this->wetan = Zona::factory()->create(['nama' => 'Gang Wetan', 'urutan' => 1]);
        $this->kulon = Zona::factory()->create(['nama' => 'Gang Kulon', 'urutan' => 2]);

        $this->ketuaWetan = $this->buatPetugas(['nama' => 'Budi Ketua']);
        $this->ketuaWetan->forceFill(['zona_id' => $this->wetan->id])->save();
        $this->wetan->forceFill(['ketua_petugas_id' => $this->ketuaWetan->id])->save();

        $this->ketuaKulon = $this->buatPetugas(['nama' => 'Andi Ketua']);
        $this->ketuaKulon->forceFill(['zona_id' => $this->kulon->id])->save();
        $this->kulon->forceFill(['ketua_petugas_id' => $this->ketuaKulon->id])->save();

        $this->biasa = $this->buatPetugas(['nama' => 'Citra']);
        $this->biasa->forceFill(['zona_id' => $this->wetan->id])->save();

        $this->headerKetuaWetan = $this->loginMobile($this->ketuaWetan, 'hp-ketua-wetan');
        $this->headerKetuaKulon = $this->loginMobile($this->ketuaKulon, 'hp-ketua-kulon');
        $this->headerBiasa = $this->loginMobile($this->biasa, 'hp-citra');

        // Malam 18 Nov: Citra bertugas di Wetan (ketua Wetan TIDAK terjadwal malam ini)
        // dan mencatat satu rumah Wetan.
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($this->biasa, self::TANGGAL_TUGAS, $this->wetan->id);
        $this->tugasBiasa = $tugas;
        $this->rumahWetan = $this->buatRumahDenganQr(['kode_rumah' => 'W-01', 'zona_id' => $this->wetan->id])['rumah'];
        PencatatanJimpitan::create([
            'id' => (string) Str::uuid(),
            'periode_id' => $jadwal->periode_id,
            'rumah_id' => $this->rumahWetan->id,
            'tugas_id' => $tugas->id,
            'petugas_id' => $this->biasa->id,
            'nominal_tagihan' => 2000,
            'nominal_diterima' => 2000,
            'status' => 'terkumpul',
            'metode_input' => 'manual',
            'catatan' => 'Uji pantauan',
            'dicatat_at_perangkat' => CarbonImmutable::parse(self::TANGGAL_TUGAS.' 19:30:00', 'Asia/Jakarta'),
        ]);
    }

    private function pantauan(array $header, string $path): TestResponse
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($header)->getJson($path);
    }

    private function detail(array $header): TestResponse
    {
        $periodeId = $this->tugasBiasa->periode_id;

        return $this->pantauan($header, "/api/v1/mobile/pantauan-regu/detail?periode_id={$periodeId}&tanggal=".self::TANGGAL_TUGAS);
    }

    public function test_ketua_melihat_daftar_malam_zonanya(): void
    {
        $respons = $this->pantauan($this->headerKetuaWetan, '/api/v1/mobile/pantauan-regu')->assertOk()
            ->assertJsonPath('data.zona.id', $this->wetan->id)
            ->assertJsonPath('data.zona.nama', 'Gang Wetan');

        $malam = $respons->json('data.malam');
        $this->assertCount(1, $malam);
        $this->assertSame($this->tugasBiasa->periode_id, $malam[0]['periode_id']);
        $this->assertSame(self::TANGGAL_TUGAS, $malam[0]['tanggal']);
        $this->assertNotEmpty($malam[0]['periode_kode']);
    }

    public function test_ketua_membuka_detail_regu_zonanya_saat_tidak_terjadwal(): void
    {
        $respons = $this->detail($this->headerKetuaWetan)->assertOk()
            ->assertJsonPath('data.tugas_saya_id', null)
            ->assertJsonPath('data.regu.zona.id', $this->wetan->id)
            ->assertJsonPath('data.regu.tanggal_tugas', self::TANGGAL_TUGAS);

        // Anggota regu malam itu hanya Citra; ketua tidak termasuk (tidak terjadwal).
        $anggota = $respons->json('data.anggota');
        $this->assertCount(1, $anggota);
        $this->assertSame($this->biasa->id, $anggota[0]['petugas']['id']);
        $this->assertNull($anggota[0]['petugas']['ketua_zona']);

        // Rincian per rumah memuat pencatatan Citra.
        $rumah = collect($respons->json('data.rumah'))->firstWhere('kode_rumah', 'W-01');
        $this->assertTrue($rumah['sudah_ditarik']);
        $this->assertSame($this->biasa->id, $rumah['pencatatan']['petugas']['id']);
        $this->assertSame(2000, $rumah['pencatatan']['nominal_diterima']);
    }

    public function test_label_ketua_zona_muncul_pada_anggota_yang_ketua(): void
    {
        // Malam lain (19 Nov, periode sama): ketua Wetan sendiri yang bertugas.
        $this->siapkanTugas($this->ketuaWetan, '2026-11-19', $this->wetan->id);

        $respons = $this->pantauan(
            $this->headerKetuaWetan,
            "/api/v1/mobile/pantauan-regu/detail?periode_id={$this->tugasBiasa->periode_id}&tanggal=2026-11-19",
        )->assertOk();

        $anggota = collect($respons->json('data.anggota'))->firstWhere('petugas.id', $this->ketuaWetan->id);
        $this->assertNotNull($anggota);
        $this->assertSame('Gang Wetan', $anggota['petugas']['ketua_zona']);
    }

    public function test_bukan_ketua_mendapat_404(): void
    {
        $this->assertError($this->pantauan($this->headerBiasa, '/api/v1/mobile/pantauan-regu'), 404, 'TIDAK_DITEMUKAN');
        $this->assertError($this->detail($this->headerBiasa), 404, 'TIDAK_DITEMUKAN');
    }

    public function test_ketua_zona_lain_tidak_bisa_membuka_detail_zona_ini(): void
    {
        // Ketua Kulon sah sebagai ketua — tetapi malam 18 Nov hanya ada jadwal Wetan.
        $this->assertError($this->detail($this->headerKetuaKulon), 404, 'TIDAK_DITEMUKAN');

        // Daftar malamnya pun hanya zonanya sendiri (kosong — Kulon belum ada jadwal).
        $this->pantauan($this->headerKetuaKulon, '/api/v1/mobile/pantauan-regu')->assertOk()
            ->assertJsonPath('data.zona.id', $this->kulon->id)
            ->assertJsonPath('data.malam', []);
    }
}
