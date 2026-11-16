<?php

namespace Tests\Feature\Verifikasi;

use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class VerifikasiTugasTest extends TestCase
{
    use MembuatDataOperasional;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
    }

    /** Petugas mencatat 2 rumah (2000 + 1000), absen pulang, lalu menyerahkan 3000. */
    private function tugasDiserahkan(): array
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);
        $this->absenMasuk($header, $jadwal);
        ['rumah' => $r1, 'qr' => $q1] = $this->buatRumahDenganQr();
        ['rumah' => $r2, 'qr' => $q2] = $this->buatRumahDenganQr();
        $this->push($header, [
            $this->itemPencatatan($tugas, $r1, $q1),
            $this->itemPencatatan($tugas, $r2, $q2, ['nominal_diterima' => 1000, 'status' => 'sebagian', 'catatan' => 'Kurang']),
        ]);
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $jadwal->id])->assertCreated();
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson("/api/v1/mobile/tugas/{$tugas->id}/serahkan", ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 2])->assertOk();
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        return [$tugas, $header, $petugas];
    }

    public function test_disetujui_membuat_kas_masuk_terverifikasi(): void
    {
        [$tugas] = $this->tugasDiserahkan();

        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 3000])
            ->assertOk()
            ->assertJsonPath('data.tugas.status', 'diverifikasi')
            ->assertJsonPath('data.verifikasi.selisih', 0)
            ->assertJsonPath('data.kas.nomor', 'KM-2026-000001')
            ->assertJsonPath('data.kas.status', 'diverifikasi')
            ->assertJsonPath('data.kas.kategori.nama', 'Jimpitan')
            ->assertJsonPath('data.kas.nominal', 3000);

        $this->getJson('/api/v1/admin/kas/saldo')->assertOk()->assertJsonPath('data.saldo', 3000);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'tugas.verifikasi', 'entitas_id' => $tugas->id]);
    }

    public function test_uang_diterima_berbeda_wajib_catatan_dan_kas_sebesar_uang_diterima(): void
    {
        [$tugas] = $this->tugasDiserahkan();

        $this->assertError($this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 2500]), 422, 'VALIDASI_GAGAL')
            ->assertJsonPath('error.detail.catatan.0', 'Catatan wajib diisi karena uang diterima berbeda dari total tercatat.');

        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 2500, 'catatan' => 'Kurang 500, petugas akan melunasi'])
            ->assertOk()->assertJsonPath('data.verifikasi.selisih', -500)->assertJsonPath('data.kas.nominal', 2500);
    }

    public function test_ditolak_wajib_alasan_dan_petugas_bisa_revisi(): void
    {
        [$tugas, $header] = $this->tugasDiserahkan();

        $this->assertError($this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'ditolak']), 422, 'VALIDASI_GAGAL');
        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'ditolak', 'catatan' => 'Rumah A-01 belum dicatat'])
            ->assertOk()->assertJsonPath('data.tugas.status', 'ditolak')->assertJsonPath('data.kas', null);
        $this->assertSame(0, KasTransaksi::query()->count());

        $this->lupakanAutentikasi();
        $this->withHeaders($header)->getJson("/api/v1/mobile/tugas/{$tugas->id}/rekap")->assertOk()
            ->assertJsonPath('data.verifikasi_terakhir.keputusan', 'ditolak')
            ->assertJsonPath('data.verifikasi_terakhir.catatan', 'Rumah A-01 belum dicatat');
        $this->lupakanAutentikasi();
        $pull = collect($this->withHeaders($header)->getJson('/api/v1/mobile/sync/pull')->assertOk()->json('data.tugas'))->firstWhere('id', $tugas->id);
        $this->assertSame('ditolak', $pull['keputusan_verifikasi']);
        $this->assertSame('Rumah A-01 belum dicatat', $pull['catatan_verifikasi']);

        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson("/api/v1/mobile/tugas/{$tugas->id}/serahkan", ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 2])->assertOk();

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 3000])->assertOk();
        $this->getJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi")->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_tidak_bisa_verifikasi_dua_kali_atau_tugas_belum_diserahkan(): void
    {
        [$tugas] = $this->tugasDiserahkan();
        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 3000])->assertOk();

        $this->assertError($this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 3000]), 409, 'TUGAS_BELUM_DISERAHKAN');
        $this->assertSame(1, KasTransaksi::query()->count());
    }

    public function test_total_dihitung_ulang_setelah_admin_membatalkan_pencatatan(): void
    {
        [$tugas] = $this->tugasDiserahkan();
        $sebagian = $tugas->pencatatan()->where('status', 'sebagian')->sole();
        $this->postJson("/api/v1/admin/pencatatan/{$sebagian->id}/batalkan", ['alasan' => 'Salah input'])->assertOk();

        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 2000])
            ->assertOk()->assertJsonPath('data.verifikasi.total_tercatat', 2000)->assertJsonPath('data.verifikasi.selisih', 0);
    }

    public function test_uang_nol_disetujui_tanpa_kas(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);
        $this->absenMasuk($header, $jadwal);
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $jadwal->id]);
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson("/api/v1/mobile/tugas/{$tugas->id}/serahkan", ['uang_diserahkan' => 0, 'jumlah_pencatatan' => 0])->assertOk();
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 0])
            ->assertOk()->assertJsonPath('data.kas', null);
    }

    public function test_periode_bisa_ditutup_setelah_semua_tugas_diverifikasi(): void
    {
        [$tugas] = $this->tugasDiserahkan();
        $periode = PeriodeJimpitan::query()->findOrFail($tugas->periode_id);

        $this->assertError($this->postJson("/api/v1/admin/periode/{$periode->id}/tutup"), 409, 'TUGAS_BELUM_DIVERIFIKASI');
        $this->postJson("/api/v1/admin/tugas/{$tugas->id}/verifikasi", ['keputusan' => 'disetujui', 'uang_diterima_admin' => 3000])->assertOk();
        $this->postJson("/api/v1/admin/periode/{$periode->id}/tutup")->assertOk()->assertJsonPath('data.status', 'ditutup');
    }
}
