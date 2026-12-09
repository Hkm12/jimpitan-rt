<?php

namespace Tests\Feature\Jimpitan;

use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use Illuminate\Database\QueryException;
use Illuminate\Support\Str;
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

    /**
     * Satu pencatatan aktif (push petugas A) + satu baris KONFLIK historis (petugas B).
     *
     * Disesuaikan untuk Kunci Zona Permanen (2026-12-09): dulu baris konflik dibuat
     * dengan push kedua dari petugas B, tetapi push seperti itu sekarang DITOLAK server
     * (RUMAH_SUDAH_DICATAT) sehingga konflik baru tidak lagi lahir dari push. Fitur Admin
     * yang diuji file ini bekerja atas baris konflik yang SUDAH ADA (data historis), jadi
     * baris konfliknya disemai langsung — persis keadaan data pra-perubahan.
     */
    private function konflik(): array
    {
        $a = $this->buatPetugas();
        $b = $this->buatPetugas();
        ['jadwal' => $ja, 'tugas' => $ta] = $this->siapkanTugas($a);
        ['tugas' => $tb] = $this->siapkanTugas($b);
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $ha = $this->loginMobile($a, 'hp-a');
        $this->absenMasuk($ha, $ja);
        $this->push($ha, [$this->itemPencatatan($ta, $rumah, $qr)]);

        PencatatanJimpitan::create([
            'id' => (string) Str::uuid(),
            'periode_id' => $tb->periode_id,
            'rumah_id' => $rumah->id,
            'tugas_id' => $tb->id,
            'petugas_id' => $b->id,
            'nominal_tagihan' => $rumah->nominal_default,
            'nominal_diterima' => 0,
            'status' => 'belum_bayar',
            'metode_input' => 'scan_qr',
            'qr_rumah_id' => $qr->id,
            'dicatat_at_perangkat' => now(),
            'status_data' => 'konflik',
        ]);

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
