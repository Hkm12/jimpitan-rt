<?php

namespace Tests\Feature\Regu;

use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Regu\Models\SerahanRegu;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Penyerahan bersama per regu (desain terkunci 2026-12-08): tombol Serahkan Regu terkunci
 * sampai semua rumah wilayah regu tercatat (dibayar atau KOSONG) dan tidak ada konflik;
 * boleh ditekan anggota mana pun; semua tugas anggota menjadi diserahkan sekaligus.
 * Skenario sama dengan ReguTest: Sabtu 21 Nov 2026, Blok A (Budi & Siti, 3 rumah), Blok B (Andi).
 */
class SerahkanReguTest extends TestCase
{
    use MembuatDataOperasional;

    private const SABTU = '2026-11-21';

    private Zona $blokA;

    private Zona $blokB;

    /** @var array<string, array{petugas: Petugas, tugas: TugasPetugas, header: array<string, string>, jadwal: mixed}> */
    private array $p = [];

    /** @var array<string, array{rumah: Rumah, qr: QrRumah}> */
    private array $r = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-11-21 19:30:00');
        $this->blokA = Zona::factory()->create(['nama' => 'Blok A', 'urutan' => 1]);
        $this->blokB = Zona::factory()->create(['nama' => 'Blok B', 'urutan' => 2]);

        foreach (['A-01' => $this->blokA, 'A-02' => $this->blokA, 'A-03' => $this->blokA, 'B-01' => $this->blokB] as $kode => $zona) {
            $this->r[$kode] = $this->buatRumahDenganQr(['kode_rumah' => $kode, 'zona_id' => $zona->id]);
        }

        foreach (['budi' => $this->blokA, 'siti' => $this->blokA, 'andi' => $this->blokB] as $nama => $zona) {
            $petugas = $this->buatPetugas(['nama' => ucfirst($nama)]);
            ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas, self::SABTU, $zona->id);
            $header = $this->loginMobile($petugas, "hp-{$nama}");
            $this->absenMasuk($header, $jadwal);
            $this->p[$nama] = ['petugas' => $petugas, 'tugas' => $tugas, 'header' => $header, 'jadwal' => $jadwal];
        }
    }

    private function catat(string $petugas, string $rumah, array $data = [], string $hasil = 'diterima'): void
    {
        $this->push($this->p[$petugas]['header'], [
            $this->itemPencatatan($this->p[$petugas]['tugas'], $this->r[$rumah]['rumah'], $this->r[$rumah]['qr'], $data),
        ])->assertJsonPath('data.hasil.0.hasil', $hasil);
    }

    private function pulang(string $nama): void
    {
        $this->lupakanAutentikasi();
        $this->withHeaders($this->p[$nama]['header'])->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $this->p[$nama]['jadwal']->id])->assertCreated();
    }

    private function serahkanRegu(string $nama)
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($this->p[$nama]['header'])->postJson("/api/v1/mobile/tugas/{$this->p[$nama]['tugas']->id}/regu/serahkan");
    }

    /** Budi & Siti menarik semua rumah Blok A (A-03 dicatat KOSONG/tidak ada penghuni). */
    private function tarikSemuaBlokA(): void
    {
        $this->catat('budi', 'A-01');
        $this->catat('budi', 'A-03', ['status' => 'tidak_ada_penghuni', 'nominal_diterima' => 0, 'catatan' => null]);
        $this->catat('siti', 'A-02');
    }

    public function test_serahkan_terkunci_sampai_semua_rumah_tercatat_lalu_anggota_mana_pun_bisa(): void
    {
        $this->catat('budi', 'A-01');

        // Masih 2 rumah belum ditarik → terkunci, dengan sisa rumah pada detail.
        $this->assertError($this->serahkanRegu('budi'), 409, 'REGU_BELUM_SELESAI')
            ->assertJsonPath('error.detail.belum_ditarik', 2);

        $this->tarikSemuaBlokASisa();
        $this->pulang('budi');
        $this->pulang('siti');

        // Ditekan oleh Siti (bukan "ketua") — seluruh regu ikut diserahkan.
        $this->serahkanRegu('siti')->assertOk()
            ->assertJsonPath('data.ringkasan.selesai', true)
            ->assertJsonPath('data.ringkasan.anggota_sudah_serah', 2)
            ->assertJsonPath('data.ringkasan.total_diterima', 4000)
            ->assertJsonPath('data.serahan.diserahkan_oleh.nama', 'Siti')
            ->assertJsonPath('data.serahan.ada_foto', false);

        $tugas = TugasPetugas::query()->whereIn('id', [$this->p['budi']['tugas']->id, $this->p['siti']['tugas']->id])
            ->orderBy('uang_diserahkan')->get();
        $this->assertSame(['diserahkan', 'diserahkan'], $tugas->pluck('status')->map->value->all());
        $this->assertSame([2000, 2000], $tugas->pluck('uang_diserahkan')->all());
        $this->assertSame(1, SerahanRegu::query()->count());
        $this->assertDatabaseHas('audit_log', ['aksi' => 'regu.serahkan']);

        // Tekan ulang: idempoten, tidak membuat catatan serahan kedua.
        $this->serahkanRegu('budi')->assertOk();
        $this->assertSame(1, SerahanRegu::query()->count());
    }

    private function tarikSemuaBlokASisa(): void
    {
        $this->catat('budi', 'A-03', ['status' => 'tidak_ada_penghuni', 'nominal_diterima' => 0, 'catatan' => null]);
        $this->catat('siti', 'A-02');
    }

    public function test_serahkan_menunggu_semua_anggota_absen_pulang(): void
    {
        $this->tarikSemuaBlokA();
        $this->pulang('budi');

        $this->assertError($this->serahkanRegu('budi'), 409, 'ANGGOTA_BELUM_PULANG')
            ->assertJsonPath('error.detail.belum_pulang.0', 'Siti');

        $this->pulang('siti');
        $this->serahkanRegu('budi')->assertOk();
    }

    public function test_konflik_menghalangi_serahkan_sampai_admin_memutuskan(): void
    {
        $this->catat('budi', 'A-01');
        // Sejak Kunci Zona Permanen (2026-12-09), catatan kedua dari petugas LAIN ditolak
        // server (RUMAH_SUDAH_DICATAT) sehingga konflik baru tidak lagi lahir dari push.
        // Baris konflik HISTORIS (pra-perubahan) tetap ada dan tetap menghalangi Serahkan
        // sampai Admin memutuskan (A-24) — skenario itu diuji di sini dengan menyemai
        // baris konflik Siti secara langsung, mewakili data historis.
        PencatatanJimpitan::create([
            'id' => (string) Str::uuid(),
            'periode_id' => $this->p['siti']['tugas']->periode_id,
            'rumah_id' => $this->r['A-01']['rumah']->id,
            'tugas_id' => $this->p['siti']['tugas']->id,
            'petugas_id' => $this->p['siti']['petugas']->id,
            'nominal_tagihan' => 2000,
            'nominal_diterima' => 2000,
            'status' => 'terkumpul',
            'metode_input' => 'scan_qr',
            'qr_rumah_id' => $this->r['A-01']['qr']->id,
            'dicatat_at_perangkat' => CarbonImmutable::parse(self::SABTU.' 19:35:00', 'Asia/Jakarta'),
            'status_data' => 'konflik',
        ]);
        $this->catat('budi', 'A-03', ['status' => 'tidak_ada_penghuni', 'nominal_diterima' => 0, 'catatan' => null]);
        $this->catat('siti', 'A-02');
        $this->pulang('budi');
        $this->pulang('siti');

        $this->assertError($this->serahkanRegu('budi'), 409, 'REGU_ADA_KONFLIK');
    }

    public function test_bukan_anggota_tidak_bisa_menyerahkan_regu_lain(): void
    {
        $this->lupakanAutentikasi();
        $this->withHeaders($this->p['andi']['header'])
            ->postJson("/api/v1/mobile/tugas/{$this->p['budi']['tugas']->id}/regu/serahkan")
            ->assertNotFound();
    }

    public function test_setelah_serahkan_bersama_bendahara_memverifikasi_satu_kali_dan_satu_kas(): void
    {
        $this->tarikSemuaBlokA();
        $this->pulang('budi');
        $this->pulang('siti');
        $this->serahkanRegu('budi')->assertOk();

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin ??= $this->buatAdmin());
        $this->postJson('/api/v1/admin/setoran-regu', [
            'periode_id' => $this->p['budi']['tugas']->periode_id,
            'tanggal_tugas' => self::SABTU,
            'zona_id' => $this->blokA->id,
            'tugas_ids' => [$this->p['budi']['tugas']->id, $this->p['siti']['tugas']->id],
            'uang_diterima_admin' => 4000,
        ])->assertCreated()
            ->assertJsonPath('data.selisih', 0)
            ->assertJsonPath('data.serahan.diserahkan_oleh', 'Budi')
            ->assertJsonPath('data.serahan.ada_foto', false);

        $this->assertSame(['diverifikasi', 'diverifikasi'], TugasPetugas::query()
            ->whereIn('id', [$this->p['budi']['tugas']->id, $this->p['siti']['tugas']->id])
            ->pluck('status')->map->value->all());
        $this->assertSame(1, KasTransaksi::query()->count());
    }

    public function test_foto_regu_opsional_ditempel_dan_bisa_dilihat_anggota_dan_admin(): void
    {
        Storage::fake('local');
        $this->tarikSemuaBlokA();
        $this->pulang('budi');
        $this->pulang('siti');
        $serahanId = $this->serahkanRegu('budi')->assertOk()->json('data.serahan.id');

        $this->lupakanAutentikasi();
        $this->withHeaders($this->p['siti']['header'])->postJson("/api/v1/mobile/tugas/{$this->p['siti']['tugas']->id}/regu/foto", [
            'foto' => UploadedFile::fake()->create('foto-regu.jpg', 120, 'image/jpeg'),
        ])->assertOk()->assertJsonPath('data.ada_foto', true);

        // Anggota regu lain bisa melihatnya; petugas regu lain tidak.
        $this->lupakanAutentikasi();
        $this->withHeaders($this->p['budi']['header'])->get("/api/v1/mobile/tugas/{$this->p['budi']['tugas']->id}/regu/foto")->assertOk();
        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($this->p['andi']['header'])->getJson("/api/v1/mobile/tugas/{$this->p['andi']['tugas']->id}/regu/foto"), 404, 'FOTO_TIDAK_ADA');

        // Admin melihat foto yang sama dari layar verifikasi.
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin ??= $this->buatAdmin());
        $this->get("/api/v1/admin/regu/serahan/{$serahanId}/foto")->assertOk();
    }

    public function test_foto_sebelum_serahkan_ditolak(): void
    {
        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($this->p['budi']['header'])->postJson("/api/v1/mobile/tugas/{$this->p['budi']['tugas']->id}/regu/foto", [
            'foto' => UploadedFile::fake()->create('foto-regu.jpg', 120, 'image/jpeg'),
        ]), 409, 'REGU_BELUM_DISERAHKAN');
    }
}
