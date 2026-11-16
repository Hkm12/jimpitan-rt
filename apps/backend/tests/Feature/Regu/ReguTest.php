<?php

namespace Tests\Feature\Regu;

use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Regu = petugas pada periode + tanggal + zona yang sama (K-34).
 * Skenario: Sabtu 21 Nov 2026, Regu Blok A (Budi & Siti), Regu Blok B (Andi).
 */
class ReguTest extends TestCase
{
    use MembuatDataOperasional;

    private const SABTU = '2026-11-21';

    private Zona $blokA;

    private Zona $blokB;

    /** @var array<string, array{petugas: Petugas, tugas: TugasPetugas, header: array<string, string>}> */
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

    private function catat(string $petugas, string $rumah, array $data = []): void
    {
        $this->push($this->p[$petugas]['header'], [
            $this->itemPencatatan($this->p[$petugas]['tugas'], $this->r[$rumah]['rumah'], $this->r[$rumah]['qr'], $data),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima');
    }

    private function selesaiDanSerahkan(string $nama, int $uang, int $jumlah): void
    {
        $this->lupakanAutentikasi();
        $this->withHeaders($this->p[$nama]['header'])->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $this->p[$nama]['jadwal']->id])->assertCreated();
        $this->lupakanAutentikasi();
        $this->withHeaders($this->p[$nama]['header'])->postJson("/api/v1/mobile/tugas/{$this->p[$nama]['tugas']->id}/serahkan", [
            'uang_diserahkan' => $uang, 'jumlah_pencatatan' => $jumlah,
        ])->assertOk();
    }

    private function regu(string $nama)
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($this->p[$nama]['header'])->getJson("/api/v1/mobile/tugas/{$this->p[$nama]['tugas']->id}/regu")->assertOk();
    }

    public function test_hp_petugas_melihat_regu_sendiri_secara_realtime(): void
    {
        $this->catat('budi', 'A-01');                                                     // 2000
        $this->catat('siti', 'A-02', ['nominal_diterima' => 1000, 'status' => 'sebagian', 'catatan' => 'Kurang']);
        $this->catat('andi', 'B-01');                                                     // regu lain

        $r = $this->regu('budi')
            ->assertJsonPath('data.regu.nama', 'Blok A')
            ->assertJsonPath('data.regu.tanggal_tugas', self::SABTU)
            ->assertJsonPath('data.regu.status', 'berlangsung')
            ->assertJsonPath('data.ringkasan.anggota_total', 2)
            ->assertJsonPath('data.ringkasan.jumlah_rumah', 3)
            ->assertJsonPath('data.ringkasan.sudah_ditarik', 2)
            ->assertJsonPath('data.ringkasan.belum_ditarik', 1)
            ->assertJsonPath('data.ringkasan.total_diterima', 3000)
            ->assertJsonPath('data.tugas_saya_id', $this->p['budi']['tugas']->id)
            ->json('data');

        $rumah = collect($r['rumah'])->keyBy('kode_rumah');
        $this->assertSame('Budi', $rumah['A-01']['pencatatan']['petugas']['nama']);
        $this->assertSame('Siti', $rumah['A-02']['pencatatan']['petugas']['nama']);
        $this->assertFalse($rumah['A-03']['sudah_ditarik']);
        $this->assertArrayNotHasKey('B-01', $rumah->all());

        $anggota = collect($r['anggota'])->keyBy(fn ($a) => $a['petugas']['nama']);
        $this->assertSame(2000, $anggota['Budi']['total_diterima']);
        $this->assertSame(1000, $anggota['Siti']['total_diterima']);

        // Regu Blok B terpisah.
        $this->regu('andi')->assertJsonPath('data.regu.nama', 'Blok B')->assertJsonPath('data.ringkasan.total_diterima', 2000);
    }

    public function test_petugas_tidak_bisa_melihat_regu_lewat_tugas_orang_lain(): void
    {
        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($this->p['andi']['header'])
            ->getJson("/api/v1/mobile/tugas/{$this->p['budi']['tugas']->id}/regu"), 404, 'TIDAK_DITEMUKAN');
    }

    public function test_pull_menyertakan_nama_pencatat_rumah(): void
    {
        $this->catat('siti', 'A-02');

        $this->lupakanAutentikasi();
        $penanda = collect($this->withHeaders($this->p['budi']['header'])->getJson('/api/v1/mobile/sync/pull')->json('data.pencatatan'))
            ->firstWhere('milik_saya', false);
        $this->assertSame('Siti', $penanda['petugas_nama']);
        $this->assertArrayNotHasKey('nominal_diterima', $penanda);
    }

    public function test_admin_memantau_semua_regu_pada_hari_penarikan(): void
    {
        $this->catat('budi', 'A-01');
        $this->catat('andi', 'B-01');
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        $this->getJson('/api/v1/admin/pantau')->assertOk()
            ->assertJsonPath('data.periode.kode', '2026-W47')
            ->assertJsonPath('data.tanggal', self::SABTU)
            ->assertJsonPath('data.tanggal_tersedia', [self::SABTU])
            ->assertJsonCount(2, 'data.regu')
            ->assertJsonPath('data.regu.0.regu.nama', 'Blok A')
            ->assertJsonPath('data.regu.0.ringkasan.total_diterima', 2000)
            ->assertJsonPath('data.regu.0.ringkasan.belum_ditarik', 2)
            ->assertJsonPath('data.regu.1.regu.nama', 'Blok B');
    }

    public function test_setoran_gabungan_satu_kas_per_regu(): void
    {
        $this->catat('budi', 'A-01');
        $this->catat('budi', 'A-03');
        $this->catat('siti', 'A-02', ['nominal_diterima' => 1000, 'status' => 'sebagian', 'catatan' => 'Kurang']);
        $this->selesaiDanSerahkan('budi', 4000, 2);
        $this->selesaiDanSerahkan('siti', 1000, 1);
        $this->regu('budi')->assertJsonPath('data.regu.status', 'siap_disetor')->assertJsonPath('data.ringkasan.anggota_sudah_serah', 2);

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $payload = [
            'periode_id' => $this->p['budi']['tugas']->periode_id,
            'tanggal_tugas' => self::SABTU,
            'zona_id' => $this->blokA->id,
            'tugas_ids' => [$this->p['budi']['tugas']->id, $this->p['siti']['tugas']->id],
        ];

        $this->assertError($this->postJson('/api/v1/admin/setoran-regu', $payload + ['uang_diterima_admin' => 4500]), 422, 'VALIDASI_GAGAL');

        $this->postJson('/api/v1/admin/setoran-regu', $payload + ['uang_diterima_admin' => 5000])->assertCreated()
            ->assertJsonPath('data.regu', 'Blok A')
            ->assertJsonPath('data.jumlah_tugas', 2)
            ->assertJsonPath('data.total_tercatat', 5000)
            ->assertJsonPath('data.selisih', 0)
            ->assertJsonPath('data.kas.nomor', 'KM-2026-000001')
            ->assertJsonCount(2, 'data.tugas');

        $this->assertSame(1, KasTransaksi::query()->count());
        $this->assertSame(5000, KasTransaksi::query()->sole()->nominal);
        $this->assertSame(['diverifikasi', 'diverifikasi'], TugasPetugas::query()->whereIn('id', $payload['tugas_ids'])->pluck('status')->map->value->all());
        $this->getJson('/api/v1/admin/kas/saldo')->assertJsonPath('data.saldo', 5000);

        $this->regu('siti')->assertJsonPath('data.regu.status', 'sudah_disetor')->assertJsonPath('data.setoran.0.kas_nomor', 'KM-2026-000001');

        // Laporan per petugas tidak menghitung selisih palsu untuk setoran gabungan.
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->getJson('/api/v1/admin/laporan/petugas?dari=2026-11-01&sampai=2026-11-30')->assertOk()
            ->assertJsonPath('data.baris.0.selisih_verifikasi', 0);
    }

    public function test_setoran_menolak_tugas_regu_lain_atau_belum_diserahkan(): void
    {
        $this->catat('budi', 'A-01');
        $this->selesaiDanSerahkan('budi', 2000, 1);
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $dasar = ['periode_id' => $this->p['budi']['tugas']->periode_id, 'tanggal_tugas' => self::SABTU, 'zona_id' => $this->blokA->id, 'uang_diterima_admin' => 2000];

        $this->assertError($this->postJson('/api/v1/admin/setoran-regu', $dasar + ['tugas_ids' => [$this->p['andi']['tugas']->id]]), 422, 'TUGAS_BUKAN_ANGGOTA_REGU');
        $this->assertError($this->postJson('/api/v1/admin/setoran-regu', $dasar + ['tugas_ids' => [$this->p['budi']['tugas']->id, $this->p['siti']['tugas']->id]]), 409, 'TUGAS_BELUM_DISERAHKAN')
            ->assertJsonPath('error.detail.tugas_ids', [$this->p['siti']['tugas']->id]);

        // Anggota yang sudah siap boleh disetor duluan.
        $this->postJson('/api/v1/admin/setoran-regu', $dasar + ['tugas_ids' => [$this->p['budi']['tugas']->id]])->assertCreated();
        $this->assertError($this->postJson('/api/v1/admin/setoran-regu', $dasar + ['tugas_ids' => [$this->p['budi']['tugas']->id]]), 409, 'TUGAS_BELUM_DISERAHKAN');
    }

    public function test_kas_setoran_terlindungi_dan_bisa_dibalik(): void
    {
        $this->catat('andi', 'B-01');
        $this->selesaiDanSerahkan('andi', 2000, 1);
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->postJson('/api/v1/admin/setoran-regu', [
            'periode_id' => $this->p['andi']['tugas']->periode_id, 'tanggal_tugas' => self::SABTU, 'zona_id' => $this->blokB->id,
            'tugas_ids' => [$this->p['andi']['tugas']->id], 'uang_diterima_admin' => 2000,
        ])->assertCreated();
        $kas = KasTransaksi::query()->sole();

        $this->postJson("/api/v1/admin/kas/{$kas->id}/balik", ['alasan' => 'Salah hitung'])->assertCreated();
        $this->getJson('/api/v1/admin/kas/saldo')->assertJsonPath('data.saldo', 0);
        $this->getJson('/api/v1/admin/setoran-regu')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.regu', 'Blok B');
    }
}
