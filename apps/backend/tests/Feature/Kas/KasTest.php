<?php

namespace Tests\Feature\Kas;

use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Kas\Models\KategoriKas;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class KasTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs($this->buatAdmin());
    }

    private function kategori(string $nama): KategoriKas
    {
        return KategoriKas::query()->where('nama', $nama)->sole();
    }

    private function buatDraft(array $data = [])
    {
        return $this->postJson('/api/v1/admin/kas', $data + [
            'tanggal' => '2026-11-18', 'jenis' => 'keluar', 'kategori_id' => $this->kategori('Konsumsi ronda')->id,
            'nominal' => 25000, 'keterangan' => 'Kopi & gorengan ronda',
        ]);
    }

    public function test_alur_draft_verifikasi_dan_saldo(): void
    {
        $this->postJson('/api/v1/admin/kas', [
            'tanggal' => '2026-11-17', 'jenis' => 'masuk', 'kategori_id' => $this->kategori('Sumbangan')->id,
            'nominal' => 100000, 'keterangan' => 'Sumbangan warga',
        ])->assertCreated()->assertJsonPath('data.nomor', 'KM-2026-000001')->assertJsonPath('data.status', 'draft');
        $id = $this->buatDraft()->assertCreated()->assertJsonPath('data.nomor', 'KK-2026-000001')->json('data.id');

        $this->getJson('/api/v1/admin/kas/saldo')->assertJsonPath('data.saldo', 0); // draft belum dihitung

        foreach (KasTransaksi::query()->pluck('id') as $kas) {
            $this->postJson("/api/v1/admin/kas/{$kas}/verifikasi")->assertOk()->assertJsonPath('data.status', 'diverifikasi');
        }
        $this->getJson('/api/v1/admin/kas/saldo')->assertJsonPath('data.saldo', 75000)
            ->assertJsonPath('data.total_masuk', 100000)->assertJsonPath('data.total_keluar', 25000);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'kas.verifikasi', 'entitas_id' => $id]);
    }

    public function test_draft_bisa_diubah_dibatalkan_dihapus_tetapi_terverifikasi_tidak(): void
    {
        $id = $this->buatDraft()->json('data.id');
        $this->putJson("/api/v1/admin/kas/{$id}", ['nominal' => 30000])->assertOk()->assertJsonPath('data.nominal', 30000);
        $this->postJson("/api/v1/admin/kas/{$id}/verifikasi")->assertOk();

        $this->assertError($this->putJson("/api/v1/admin/kas/{$id}", ['nominal' => 1]), 409, 'KAS_BUKAN_DRAFT');
        $this->assertError($this->deleteJson("/api/v1/admin/kas/{$id}"), 409, 'KAS_BUKAN_DRAFT');
        $this->assertError($this->postJson("/api/v1/admin/kas/{$id}/batalkan", ['alasan' => 'x']), 409, 'KAS_BUKAN_DRAFT');

        $draft = $this->buatDraft()->json('data.id');
        $this->postJson("/api/v1/admin/kas/{$draft}/batalkan", ['alasan' => 'Salah catat'])->assertOk()->assertJsonPath('data.status', 'dibatalkan');
        $draft2 = $this->buatDraft()->json('data.id');
        $this->deleteJson("/api/v1/admin/kas/{$draft2}")->assertNoContent();
    }

    public function test_database_menolak_hapus_atau_ubah_transaksi_terverifikasi(): void
    {
        $id = $this->buatDraft()->json('data.id');
        $this->postJson("/api/v1/admin/kas/{$id}/verifikasi")->assertOk();

        try {
            KasTransaksi::query()->whereKey($id)->delete();
            $this->fail('Seharusnya ditolak trigger.');
        } catch (QueryException $e) {
            $this->assertStringContainsString('tidak boleh dihapus', $e->getMessage());
        }

        $this->expectException(QueryException::class);
        KasTransaksi::query()->whereKey($id)->update(['nominal' => 1]);
    }

    public function test_pembalikan_mengoreksi_saldo_dan_hanya_sekali(): void
    {
        $id = $this->buatDraft()->json('data.id');
        $this->postJson("/api/v1/admin/kas/{$id}/verifikasi");

        $this->assertError($this->postJson("/api/v1/admin/kas/{$id}/balik"), 422, 'VALIDASI_GAGAL');
        $pembalik = $this->postJson("/api/v1/admin/kas/{$id}/balik", ['alasan' => 'Nominal salah'])->assertCreated()
            ->assertJsonPath('data.jenis', 'masuk')
            ->assertJsonPath('data.sumber', 'pembalikan')
            ->assertJsonPath('data.status', 'diverifikasi')
            ->assertJsonPath('data.transaksi_asal.id', $id)
            ->json('data.id');

        $this->getJson('/api/v1/admin/kas/saldo')->assertJsonPath('data.saldo', 0);
        $this->getJson("/api/v1/admin/kas/{$id}")->assertJsonPath('data.dibalik_oleh.id', $pembalik);
        $this->assertError($this->postJson("/api/v1/admin/kas/{$id}/balik", ['alasan' => 'lagi']), 409, 'KAS_SUDAH_DIBALIK');
        $this->assertError($this->postJson("/api/v1/admin/kas/{$pembalik}/balik", ['alasan' => 'x']), 409, 'KAS_PEMBALIK');
    }

    public function test_kategori_harus_cocok_dan_bukan_kategori_sistem(): void
    {
        $this->assertError($this->buatDraft(['kategori_id' => $this->kategori('Sumbangan')->id]), 422, 'VALIDASI_GAGAL')
            ->assertJsonPath('error.detail.kategori_id.0', 'Kategori Sumbangan bukan untuk kas keluar.');
        $this->assertError($this->buatDraft(['jenis' => 'masuk', 'kategori_id' => KategoriKas::sistemByKode('JIMPITAN')->id]), 422, 'VALIDASI_GAGAL');
    }

    public function test_kelola_kategori(): void
    {
        $id = $this->postJson('/api/v1/admin/kategori-kas', ['nama' => 'Listrik pos ronda', 'jenis' => 'keluar'])->assertCreated()->json('data.id');
        $this->putJson("/api/v1/admin/kategori-kas/{$id}", ['aktif' => false])->assertOk()->assertJsonPath('data.aktif', false);
        $this->deleteJson("/api/v1/admin/kategori-kas/{$id}")->assertNoContent();

        $sistem = KategoriKas::sistemByKode('JIMPITAN');
        $this->assertError($this->deleteJson("/api/v1/admin/kategori-kas/{$sistem->id}"), 409, 'KATEGORI_SISTEM');
        $this->buatDraft(); // memakai kategori "Konsumsi ronda"
        $this->assertError($this->deleteJson('/api/v1/admin/kategori-kas/'.$this->kategori('Konsumsi ronda')->id), 409, 'KATEGORI_DIPAKAI');
    }

    public function test_lampiran_bukti_disimpan_privat_dan_bisa_diunduh(): void
    {
        Storage::fake('local');
        $id = $this->buatDraft(['lampiran' => UploadedFile::fake()->image('nota.jpg')])->assertCreated()
            ->assertJsonPath('data.ada_lampiran', true)->json('data.id');

        $this->get("/api/v1/admin/kas/{$id}/lampiran")->assertOk()->assertDownload();
        $this->assertError($this->buatDraft(['lampiran' => UploadedFile::fake()->create('virus.exe', 10)]), 422, 'VALIDASI_GAGAL');
    }

    public function test_nomor_berurutan_per_tahun(): void
    {
        $this->buatDraft(['tanggal' => '2026-12-31'])->assertJsonPath('data.nomor', 'KK-2026-000001');
        $this->buatDraft(['tanggal' => '2027-01-01'])->assertJsonPath('data.nomor', 'KK-2027-000001');
        $this->buatDraft(['tanggal' => '2026-12-30'])->assertJsonPath('data.nomor', 'KK-2026-000002');
    }
}
