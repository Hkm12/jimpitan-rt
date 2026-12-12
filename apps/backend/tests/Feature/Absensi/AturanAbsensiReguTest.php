<?php

namespace Tests\Feature\Absensi;

use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Pengaturan\Models\Pengaturan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Aturan absensi desain 2026-12-08:
 *  - absen masuk online DITUTUP setelah regu diserahkan (offline yang menyusul tidak ditolak keras);
 *  - absen pulang mode regu hanya setelah semua rumah regu selesai ditarik;
 *  - kehadiran sah = absen masuk + minimal 1 penarikan, atau konfirmasi manual bendahara/Admin;
 *    yang tidak memenuhi → denda tidak hadir terbit seperti biasa mulai H+2.
 */
class AturanAbsensiReguTest extends TestCase
{
    use MembuatDataOperasional;

    private const SABTU = '2026-11-21';

    private Zona $blokA;

    /** @var array<string, array{rumah: Rumah, qr: QrRumah}> */
    private array $r = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-11-21 19:30:00');
        Pengaturan::query()->updateOrCreate(['kunci' => 'denda.berlaku_mulai'], ['nilai' => '2026-11-01']);
        $this->blokA = Zona::factory()->create(['nama' => 'Blok A', 'urutan' => 1]);
        foreach (['A-01', 'A-02', 'A-03'] as $kode) {
            $this->r[$kode] = $this->buatRumahDenganQr(['kode_rumah' => $kode, 'zona_id' => $this->blokA->id]);
        }
    }

    /** @return array{petugas: Petugas, jadwal: JadwalPetugas, tugas: TugasPetugas, header: array<string, string>} */
    private function petugasRegu(string $nama): array
    {
        $petugas = $this->buatPetugas(['nama' => $nama]);
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas, self::SABTU, $this->blokA->id);
        $header = $this->loginMobile($petugas, 'hp-'.strtolower($nama));
        $this->absenMasuk($header, $jadwal);

        return ['petugas' => $petugas, 'jadwal' => $jadwal, 'tugas' => $tugas, 'header' => $header];
    }

    private function catat(array $siapa, string $rumah, array $data = []): void
    {
        $this->push($siapa['header'], [
            $this->itemPencatatan($siapa['tugas'], $this->r[$rumah]['rumah'], $this->r[$rumah]['qr'], $data),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima');
    }

    private function pulang(array $siapa, array $payload = [])
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($siapa['header'])->postJson('/api/v1/mobile/absensi/pulang', $payload + ['jadwal_id' => $siapa['jadwal']->id]);
    }

    private function prosesDenda()
    {
        $this->lupakanAutentikasi();

        return $this->actingAs($this->admin ??= $this->buatAdmin())->postJson('/api/v1/admin/denda/proses')->assertOk();
    }

    public function test_pulang_mode_regu_hanya_setelah_regu_selesai(): void
    {
        $budi = $this->petugasRegu('Budi');
        $siti = $this->petugasRegu('Siti');
        $this->catat($budi, 'A-01');

        // Regu belum selesai: pulang mode regu ditolak…
        $this->assertError($this->pulang($budi, ['mode_regu' => true]), 409, 'REGU_BELUM_SELESAI');
        // …tetapi alur lama (tanpa mode_regu) tetap bisa — kompatibilitas klien lama.
        $this->pulang($budi)->assertCreated();

        $this->catat($siti, 'A-02');
        $this->catat($siti, 'A-03', ['status' => 'tidak_ada_penghuni', 'nominal_diterima' => 0, 'catatan' => null]);
        $this->pulang($siti, ['mode_regu' => true])->assertCreated();
    }

    public function test_absen_masuk_ditutup_setelah_serahkan_regu_tetapi_offline_tidak_ditolak_keras(): void
    {
        $budi = $this->petugasRegu('Budi');
        $siti = $this->petugasRegu('Siti');
        $this->catat($budi, 'A-01');
        $this->catat($budi, 'A-03', ['status' => 'tidak_ada_penghuni', 'nominal_diterima' => 0, 'catatan' => null]);
        $this->catat($siti, 'A-02');
        $this->pulang($budi)->assertCreated();
        $this->pulang($siti)->assertCreated();

        $this->lupakanAutentikasi();
        $this->withHeaders($budi['header'])->postJson("/api/v1/mobile/tugas/{$budi['tugas']->id}/regu/serahkan")->assertOk();

        // Anggota susulan pada regu yang sama: absen masuk online ditolak (sudah ditutup)…
        $agus = $this->buatPetugas(['nama' => 'Agus']);
        ['jadwal' => $jadwalAgus] = $this->siapkanTugas($agus, self::SABTU, $this->blokA->id);
        $headerAgus = $this->loginMobile($agus, 'hp-agus');
        $this->lupakanAutentikasi();
        $this->assertError(
            $this->withHeaders($headerAgus)->postJson('/api/v1/mobile/absensi/masuk', ['jadwal_id' => $jadwalAgus->id]),
            409,
            'ABSEN_SUDAH_DITUTUP',
        );

        // …tetapi absen masuk offline yang menyusul lewat sinkronisasi tetap diterima (perlu tinjauan).
        $this->push($headerAgus, [[
            'jenis' => 'absensi', 'id' => (string) Str::uuid(),
            'data' => ['jadwal_id' => $jadwalAgus->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-11-21T19:05:00+07:00'],
        ]])->assertJsonPath('data.hasil.0.hasil', 'diterima');
    }

    public function test_denda_terbit_untuk_absen_tanpa_penarikan(): void
    {
        $this->petugasRegu('Budi'); // absen masuk saja, tidak menarik satu rumah pun

        $this->travelTo(now()->addDays(3));
        $this->prosesDenda()->assertJsonPath('data.diterbitkan', 1);
    }

    public function test_tidak_denda_bila_ada_penarikan(): void
    {
        $budi = $this->petugasRegu('Budi');
        $this->catat($budi, 'A-01');

        $this->travelTo(now()->addDays(3));
        $this->prosesDenda()->assertJsonPath('data.diterbitkan', 0);
    }

    public function test_konfirmasi_manual_menyelamatkan_dari_denda_dan_tercatat_di_audit(): void
    {
        $budi = $this->petugasRegu('Budi'); // hadir, tetapi malam itu tidak menarik rumah
        $absensi = AbsensiPetugas::query()->where('jadwal_id', $budi['jadwal']->id)->sole();

        $this->travelTo(now()->addDays(3));

        // Sebelum dikonfirmasi: tidak dihitung hadir (0 penarikan, masa tenggang lewat).
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin ??= $this->buatAdmin());
        $this->getJson("/api/v1/admin/absensi?petugas_id={$budi['petugas']->id}")->assertOk()
            ->assertJsonPath('data.0.jumlah_penarikan', 0)
            ->assertJsonPath('data.0.dihitung_hadir', false)
            ->assertJsonPath('data.0.konfirmasi_manual', null);

        $this->assertError(
            $this->postJson("/api/v1/admin/absensi/{$absensi->id}/konfirmasi-kehadiran", []),
            422,
            'VALIDASI_GAGAL',
        );
        $this->postJson("/api/v1/admin/absensi/{$absensi->id}/konfirmasi-kehadiran", [
            'catatan' => 'Hadir saat kumpul setor di rumah bendahara; malam itu tidak menarik rumah.',
        ])->assertOk()
            ->assertJsonPath('data.dihitung_hadir', true)
            ->assertJsonPath('data.konfirmasi_manual.catatan', 'Hadir saat kumpul setor di rumah bendahara; malam itu tidak menarik rumah.');
        $this->assertDatabaseHas('audit_log', ['aksi' => 'absensi.konfirmasi_manual']);

        // Tidak bisa dikonfirmasi dua kali.
        $this->assertError(
            $this->postJson("/api/v1/admin/absensi/{$absensi->id}/konfirmasi-kehadiran", ['catatan' => 'Ulang']),
            409,
            'SUDAH_DIKONFIRMASI',
        );

        // Dan dendanya tidak terbit.
        $this->prosesDenda()->assertJsonPath('data.diterbitkan', 0);
    }
}
