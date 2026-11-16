<?php

namespace Tests\Feature\Jimpitan;

use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use Illuminate\Database\QueryException;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class PencatatanAdminTest extends TestCase
{
    use MembuatDataOperasional;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
    }

    /** Dua petugas mencatat rumah yang sama → 1 aktif + 1 konflik. */
    private function konflik(): array
    {
        $a = $this->buatPetugas();
        $b = $this->buatPetugas();
        ['jadwal' => $ja, 'tugas' => $ta] = $this->siapkanTugas($a);
        ['jadwal' => $jb, 'tugas' => $tb] = $this->siapkanTugas($b);
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $ha = $this->loginMobile($a, 'hp-a');
        $this->absenMasuk($ha, $ja);
        $this->push($ha, [$this->itemPencatatan($ta, $rumah, $qr)]);
        $hb = $this->loginMobile($b, 'hp-b');
        $this->absenMasuk($hb, $jb);
        $this->push($hb, [$this->itemPencatatan($tb, $rumah, $qr, ['nominal_diterima' => 0, 'status' => 'belum_bayar'])]);

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        return [
            PencatatanJimpitan::query()->where('status_data', 'aktif')->sole(),
            PencatatanJimpitan::query()->where('status_data', 'konflik')->sole(),
        ];
    }

    public function test_daftar_dan_filter_pencatatan(): void
    {
        [$aktif] = $this->konflik();

        $this->getJson('/api/v1/admin/pencatatan?status_data=konflik')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson("/api/v1/admin/pencatatan/{$aktif->id}")->assertOk()
            ->assertJsonPath('data.selisih', 0)
            ->assertJsonPath('data.rumah.kode_rumah', $aktif->rumah->kode_rumah);
    }

    public function test_selesaikan_konflik_memilih_satu_yang_berlaku(): void
    {
        [$aktif, $konflik] = $this->konflik();

        $this->postJson("/api/v1/admin/pencatatan/{$konflik->id}/selesaikan-konflik", ['catatan' => 'Dicek ke warga'])
            ->assertOk()->assertJsonPath('data.status_data', 'aktif');

        $this->assertSame('dibatalkan', $aktif->refresh()->status_data->value);
        $this->assertStringContainsString('Konflik diselesaikan', $aktif->alasan_batal);
        $this->assertError($this->postJson("/api/v1/admin/pencatatan/{$konflik->id}/selesaikan-konflik"), 409, 'TIDAK_ADA_KONFLIK');
    }

    public function test_batalkan_pencatatan_wajib_alasan_dan_tercatat_di_audit(): void
    {
        [$aktif] = $this->konflik();

        $this->assertError($this->postJson("/api/v1/admin/pencatatan/{$aktif->id}/batalkan"), 422, 'VALIDASI_GAGAL');
        $this->postJson("/api/v1/admin/pencatatan/{$aktif->id}/batalkan", ['alasan' => 'Salah rumah'])->assertOk()
            ->assertJsonPath('data.status_data', 'dibatalkan')
            ->assertJsonPath('data.alasan_batal', 'Salah rumah');
        $this->assertDatabaseHas('audit_log', ['aksi' => 'pencatatan.batal', 'entitas_id' => $aktif->id]);
    }

    public function test_tidak_bisa_dikoreksi_setelah_tugas_diverifikasi(): void
    {
        [$aktif] = $this->konflik();
        $aktif->tugas->forceFill(['status' => StatusTugas::Diverifikasi])->save();

        $this->assertError($this->postJson("/api/v1/admin/pencatatan/{$aktif->id}/batalkan", ['alasan' => 'x']), 409, 'TUGAS_SUDAH_DIVERIFIKASI');
    }

    public function test_database_menolak_status_yang_tidak_konsisten(): void
    {
        [$aktif] = $this->konflik();

        $this->expectException(QueryException::class);
        PencatatanJimpitan::query()->whereKey($aktif->id)->update(['status' => 'terkumpul', 'nominal_diterima' => 1]);
    }
}
