<?php

namespace Tests\Feature\Jadwal;

use App\Modules\Jadwal\Enums\StatusTugas;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class TugasTest extends TestCase
{
    use MembuatDataOperasional;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
    }

    /** Petugas sudah absen masuk dan mencatat 2 rumah (2000 + 1000 sebagian). */
    private function tugasBerisi(): array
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

        return [$petugas, $jadwal, $tugas, $header, $r1, $q1];
    }

    private function serahkan(array $header, string $tugasId, array $data)
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($header)->postJson("/api/v1/mobile/tugas/{$tugasId}/serahkan", $data);
    }

    public function test_rekap_dan_beranda(): void
    {
        [, $jadwal, $tugas, $header] = $this->tugasBerisi();

        $this->lupakanAutentikasi();
        $this->withHeaders($header)->getJson("/api/v1/mobile/tugas/{$tugas->id}/rekap")->assertOk()
            ->assertJsonPath('data.rekap.jumlah_rumah', 2)
            ->assertJsonPath('data.rekap.total_diterima', 3000)
            ->assertJsonPath('data.rekap.total_tagihan', 4000)
            ->assertJsonPath('data.rekap.per_status.sebagian', 1);

        $this->lupakanAutentikasi();
        $this->withHeaders($header)->getJson('/api/v1/mobile/beranda')->assertOk()
            ->assertJsonPath('data.periode_berjalan.kode', '2026-W47')
            ->assertJsonPath('data.jadwal.0.id', $jadwal->id)
            ->assertJsonPath('data.jadwal.0.absensi.status', 'masuk');
    }

    public function test_serahkan_wajib_absen_pulang_dan_data_lengkap(): void
    {
        [, $jadwal, $tugas, $header] = $this->tugasBerisi();

        $this->assertError($this->serahkan($header, $tugas->id, ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 2]), 409, 'BELUM_ABSEN_PULANG');

        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $jadwal->id])->assertCreated();

        $this->assertError($this->serahkan($header, $tugas->id, ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 3]), 409, 'DATA_BELUM_TERSINKRON')
            ->assertJsonPath('error.detail.jumlah_di_server', 2);
        $this->assertError($this->serahkan($header, $tugas->id, ['uang_diserahkan' => 2500, 'jumlah_pencatatan' => 2]), 422, 'VALIDASI_GAGAL');

        $this->serahkan($header, $tugas->id, ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 2])->assertOk()
            ->assertJsonPath('data.tugas.status', 'diserahkan')
            ->assertJsonPath('data.tugas.total_tercatat', 3000)
            ->assertJsonPath('data.tugas.uang_diserahkan', 3000);
    }

    public function test_setelah_diserahkan_pencatatan_terkunci(): void
    {
        [, $jadwal, $tugas, $header, $r1, $q1] = $this->tugasBerisi();
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $jadwal->id]);
        $this->serahkan($header, $tugas->id, ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 2])->assertOk();

        ['rumah' => $r3, 'qr' => $q3] = $this->buatRumahDenganQr();
        $this->push($header, [$this->itemPencatatan($tugas, $r3, $q3)])->assertJsonPath('data.hasil.0.kode', 'TUGAS_TERKUNCI');
        $this->assertError($this->serahkan($header, $tugas->id, ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 2]), 409, 'TUGAS_TERKUNCI');
    }

    public function test_tugas_ditolak_bisa_direvisi_dan_diserahkan_ulang(): void
    {
        [, $jadwal, $tugas, $header] = $this->tugasBerisi();
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $jadwal->id]);
        $this->serahkan($header, $tugas->id, ['uang_diserahkan' => 3000, 'jumlah_pencatatan' => 2])->assertOk();
        $tugas->refresh()->forceFill(['status' => StatusTugas::Ditolak])->save(); // simulasi penolakan (Tahap 5)

        ['rumah' => $r3, 'qr' => $q3] = $this->buatRumahDenganQr();
        $this->push($header, [$this->itemPencatatan($tugas, $r3, $q3)])->assertJsonPath('data.hasil.0.hasil', 'diterima');
        $this->serahkan($header, $tugas->id, ['uang_diserahkan' => 5000, 'jumlah_pencatatan' => 3])->assertOk()
            ->assertJsonPath('data.tugas.total_tercatat', 5000);
    }

    public function test_petugas_tidak_bisa_melihat_tugas_orang_lain(): void
    {
        [, , $tugas] = $this->tugasBerisi();
        $headerLain = $this->loginMobile($this->buatPetugas(), 'hp-lain');

        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($headerLain)->getJson("/api/v1/mobile/tugas/{$tugas->id}/rekap"), 404, 'TIDAK_DITEMUKAN');
        $this->assertError($this->serahkan($headerLain, $tugas->id, ['uang_diserahkan' => 0, 'jumlah_pencatatan' => 0]), 404, 'TIDAK_DITEMUKAN');
    }

    public function test_admin_melihat_daftar_dan_detail_tugas(): void
    {
        [$petugas, , $tugas] = $this->tugasBerisi();
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        $this->getJson('/api/v1/admin/tugas?status=berlangsung')->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.petugas.kode_petugas', $petugas->kode_petugas);
        $this->getJson("/api/v1/admin/tugas/{$tugas->id}")->assertOk()
            ->assertJsonPath('data.rekap.total_diterima', 3000)
            ->assertJsonCount(2, 'data.pencatatan')
            ->assertJsonPath('data.jadwal.absensi.status', 'masuk');
    }
}
