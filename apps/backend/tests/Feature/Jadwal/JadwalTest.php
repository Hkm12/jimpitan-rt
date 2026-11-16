<?php

namespace Tests\Feature\Jadwal;

use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class JadwalTest extends TestCase
{
    use MembuatDataOperasional;

    private PeriodeJimpitan $periode;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
        $this->actingAs($this->admin = $this->buatAdmin());
        $this->artisan('jimpitan:buat-periode');
        $this->periode = PeriodeJimpitan::query()->where('kode', '2026-W47')->sole();
    }

    private function buat(array $data)
    {
        return $this->postJson('/api/v1/admin/jadwal', $data + ['periode_id' => $this->periode->id]);
    }

    public function test_membuat_jadwal_sekaligus_tugas(): void
    {
        $petugas = $this->buatPetugas();

        $id = $this->buat(['petugas_id' => $petugas->id, 'tanggal_tugas' => '2026-11-18', 'jam_mulai' => '19:00'])
            ->assertCreated()
            ->assertJsonPath('data.jam_mulai', '19:00')
            ->assertJsonPath('data.tugas.status', 'berlangsung')
            ->assertJsonPath('data.petugas.kode_petugas', $petugas->kode_petugas)
            ->json('data.id');

        $this->assertSame(1, TugasPetugas::query()->where('jadwal_id', $id)->count());
    }

    public function test_tanggal_harus_di_dalam_periode_dan_tidak_bentrok(): void
    {
        $petugas = $this->buatPetugas();

        $this->assertError($this->buat(['petugas_id' => $petugas->id, 'tanggal_tugas' => '2026-11-23']), 422, 'VALIDASI_GAGAL')
            ->assertJsonPath('error.detail.tanggal_tugas.0', 'Tanggal tugas harus di dalam periode 2026-W47.');

        $this->buat(['petugas_id' => $petugas->id, 'tanggal_tugas' => '2026-11-18'])->assertCreated();
        $this->assertError($this->buat(['petugas_id' => $petugas->id, 'tanggal_tugas' => '2026-11-18']), 422, 'VALIDASI_GAGAL');
    }

    public function test_petugas_nonaktif_tidak_bisa_dijadwalkan(): void
    {
        $petugas = $this->buatPetugas(['aktif' => false]);

        $this->assertError($this->buat(['petugas_id' => $petugas->id, 'tanggal_tugas' => '2026-11-18']), 409, 'PETUGAS_NONAKTIF');
    }

    public function test_membatalkan_jadwal_lalu_boleh_dijadwalkan_ulang(): void
    {
        $petugas = $this->buatPetugas();
        $id = $this->buat(['petugas_id' => $petugas->id, 'tanggal_tugas' => '2026-11-18'])->json('data.id');

        $this->deleteJson("/api/v1/admin/jadwal/{$id}", ['alasan' => 'Sakit'])->assertOk()
            ->assertJsonPath('data.status', 'dibatalkan')
            ->assertJsonPath('data.tugas.status', 'dibatalkan');

        $this->buat(['petugas_id' => $petugas->id, 'tanggal_tugas' => '2026-11-18'])->assertCreated();
    }

    public function test_jadwal_yang_sudah_berjalan_tidak_bisa_diubah_atau_dibatalkan(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal] = $this->siapkanTugas($petugas);
        $this->absenMasuk($this->loginMobile($petugas), $jadwal);
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        $this->assertError($this->putJson("/api/v1/admin/jadwal/{$jadwal->id}", ['tanggal_tugas' => '2026-11-19']), 409, 'JADWAL_SUDAH_BERJALAN');
        $this->assertError($this->deleteJson("/api/v1/admin/jadwal/{$jadwal->id}"), 409, 'JADWAL_SUDAH_BERJALAN');
    }

    public function test_salin_jadwal_ke_minggu_depan(): void
    {
        $a = $this->buatPetugas();
        $b = $this->buatPetugas();
        $this->buat(['petugas_id' => $a->id, 'tanggal_tugas' => '2026-11-17'])->assertCreated();
        $this->buat(['petugas_id' => $b->id, 'tanggal_tugas' => '2026-11-20'])->assertCreated();
        $minggDepan = PeriodeJimpitan::query()->where('kode', '2026-W48')->sole();

        $this->postJson('/api/v1/admin/jadwal/salin', ['dari_periode_id' => $this->periode->id, 'ke_periode_id' => $minggDepan->id])
            ->assertOk()->assertJsonPath('data.disalin', 2);
        $this->postJson('/api/v1/admin/jadwal/salin', ['dari_periode_id' => $this->periode->id, 'ke_periode_id' => $minggDepan->id])
            ->assertOk()->assertJsonPath('data.disalin', 0)->assertJsonPath('data.dilewati', 2);

        $this->getJson("/api/v1/admin/jadwal?periode_id={$minggDepan->id}")->assertOk()
            ->assertJsonPath('data.0.tanggal_tugas', '2026-11-24')
            ->assertJsonPath('data.1.tanggal_tugas', '2026-11-27');
    }
}
