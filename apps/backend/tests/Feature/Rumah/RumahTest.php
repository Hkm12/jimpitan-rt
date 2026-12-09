<?php

namespace Tests\Feature\Rumah;

use App\Modules\Pengaturan\Models\Pengaturan;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Tests\TestCase;

class RumahTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs($this->buatAdmin());
    }

    public function test_membuat_rumah_mencatat_riwayat_nominal_awal(): void
    {
        $zona = Zona::factory()->create();

        $id = $this->postJson('/api/v1/admin/rumah', [
            'kode_rumah' => ' a-01 ', 'alamat' => 'Jl. Mawar 1', 'zona_id' => $zona->id, 'nominal_default' => 3000,
        ])->assertCreated()
            ->assertJsonPath('data.kode_rumah', 'A-01')
            ->assertJsonPath('data.nominal_default', 3000)
            ->assertJsonPath('data.zona.id', $zona->id)
            ->json('data.id');

        $this->getJson("/api/v1/admin/rumah/{$id}/riwayat-nominal")->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.nominal_lama', null)
            ->assertJsonPath('data.0.nominal_baru', 3000);
    }

    public function test_nominal_default_diambil_dari_pengaturan_jika_kosong(): void
    {
        Pengaturan::create(['kunci' => 'jimpitan.nominal_default', 'nilai' => 2500]);

        $this->postJson('/api/v1/admin/rumah', ['kode_rumah' => 'B-01', 'alamat' => 'Jl. Melati 1'])
            ->assertCreated()->assertJsonPath('data.nominal_default', 2500);
    }

    public function test_mengubah_nominal_menambah_riwayat(): void
    {
        $rumah = Rumah::factory()->create(['nominal_default' => 2000]);

        $this->putJson("/api/v1/admin/rumah/{$rumah->id}", ['nominal_default' => 5000, 'alasan_perubahan_nominal' => 'Kesepakatan warga'])
            ->assertOk()->assertJsonPath('data.nominal_default', 5000);
        $this->putJson("/api/v1/admin/rumah/{$rumah->id}", ['alamat' => 'Alamat baru'])->assertOk();

        $this->getJson("/api/v1/admin/rumah/{$rumah->id}/riwayat-nominal")->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.nominal_lama', 2000)
            ->assertJsonPath('data.0.alasan', 'Kesepakatan warga');

        $this->assertDatabaseHas('audit_log', ['aksi' => 'rumah.ubah', 'entitas_id' => $rumah->id]);
    }

    public function test_kode_rumah_unik_dan_validasi_dalam_bahasa_indonesia(): void
    {
        Rumah::factory()->create(['kode_rumah' => 'A-01']);

        $this->assertError($this->postJson('/api/v1/admin/rumah', [
            'kode_rumah' => 'a-01', 'alamat' => '', 'nominal_default' => -1,
        ]), 422, 'VALIDASI_GAGAL')
            ->assertJsonPath('error.detail.kode_rumah.0', 'kode rumah sudah dipakai.')
            ->assertJsonPath('error.detail.alamat.0', 'alamat wajib diisi.')
            ->assertJsonPath('error.detail.nominal_default.0', 'nominal default minimal 0.');
    }

    public function test_kode_rumah_bekas_rumah_terhapus_boleh_dipakai_lagi(): void
    {
        $lama = Rumah::factory()->create(['kode_rumah' => 'A-01']);
        $this->deleteJson("/api/v1/admin/rumah/{$lama->id}")->assertNoContent();

        $this->postJson('/api/v1/admin/rumah', ['kode_rumah' => 'A-01', 'alamat' => 'Baru'])->assertCreated();
    }

    public function test_filter_dan_paginasi(): void
    {
        $zona = Zona::factory()->create();
        Rumah::factory()->count(3)->create(['zona_id' => $zona->id]);
        Rumah::factory()->count(2)->create();

        $this->getJson("/api/v1/admin/rumah?zona_id={$zona->id}&per_halaman=2")->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.total_halaman', 2);

        $this->getJson('/api/v1/admin/rumah?punya_qr=0')->assertOk()->assertJsonPath('meta.total', 5);
    }

    public function test_menghapus_atau_menonaktifkan_rumah_mencabut_qr_aktif(): void
    {
        $rumah = Rumah::factory()->create();
        $this->postJson("/api/v1/admin/rumah/{$rumah->id}/qr")->assertCreated();

        $this->putJson("/api/v1/admin/rumah/{$rumah->id}", ['status_hunian' => 'tidak_aktif'])->assertOk();
        $this->assertSame('dicabut', QrRumah::query()->where('rumah_id', $rumah->id)->sole()->status->value);

        $rumah2 = Rumah::factory()->create();
        $this->postJson("/api/v1/admin/rumah/{$rumah2->id}/qr")->assertCreated();
        $this->deleteJson("/api/v1/admin/rumah/{$rumah2->id}")->assertNoContent();
        $this->assertSoftDeleted('rumah', ['id' => $rumah2->id]);
        $this->assertSame('dicabut', QrRumah::query()->where('rumah_id', $rumah2->id)->sole()->status->value);
    }

    public function test_zona_tidak_bisa_dihapus_jika_masih_dipakai(): void
    {
        $zona = Zona::factory()->create();
        Rumah::factory()->create(['zona_id' => $zona->id]);

        $this->assertError($this->deleteJson("/api/v1/admin/zona/{$zona->id}"), 409, 'ZONA_MASIH_DIPAKAI');

        $kosong = Zona::factory()->create();
        $this->deleteJson("/api/v1/admin/zona/{$kosong->id}")->assertNoContent();
        $this->getJson('/api/v1/admin/zona')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.jumlah_rumah', 1);
    }

    public function test_nama_zona_unik(): void
    {
        $this->postJson('/api/v1/admin/zona', ['nama' => 'Blok A'])->assertCreated();
        $this->assertError($this->postJson('/api/v1/admin/zona', ['nama' => 'blok a']), 422, 'VALIDASI_GAGAL');
    }

    public function test_menetapkan_ketua_zona_yang_sah_tersimpan_dan_teraudit(): void
    {
        $zona = Zona::factory()->create(['nama' => 'Gang Wetan']);
        $petugas = $this->buatPetugas(['nama' => 'Budi']);
        $petugas->forceFill(['zona_id' => $zona->id])->save();

        $this->putJson("/api/v1/admin/zona/{$zona->id}", ['ketua_petugas_id' => $petugas->id])
            ->assertOk()
            ->assertJsonPath('data.ketua.id', $petugas->id)
            ->assertJsonPath('data.ketua.kode_petugas', $petugas->kode_petugas)
            ->assertJsonPath('data.ketua.nama', 'Budi');

        $this->assertSame($petugas->id, $zona->refresh()->ketua_petugas_id);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'zona.ketua', 'entitas_id' => $zona->id]);
    }

    public function test_ketua_dari_zona_lain_ditolak_422(): void
    {
        $zona = Zona::factory()->create(['nama' => 'Gang Wetan']);
        $zonaLain = Zona::factory()->create(['nama' => 'Gang Kulon']);
        $petugas = $this->buatPetugas();
        $petugas->forceFill(['zona_id' => $zonaLain->id])->save();

        $this->assertError(
            $this->putJson("/api/v1/admin/zona/{$zona->id}", ['ketua_petugas_id' => $petugas->id]),
            422,
            'VALIDASI_GAGAL',
        );
        $this->assertNull($zona->refresh()->ketua_petugas_id);
    }

    public function test_melepas_ketua_zona_dengan_null_tersimpan(): void
    {
        $zona = Zona::factory()->create(['nama' => 'Gang Wetan']);
        $petugas = $this->buatPetugas();
        $petugas->forceFill(['zona_id' => $zona->id])->save();
        $zona->forceFill(['ketua_petugas_id' => $petugas->id])->save();

        $this->putJson("/api/v1/admin/zona/{$zona->id}", ['ketua_petugas_id' => null])
            ->assertOk()->assertJsonPath('data.ketua', null);
        $this->assertNull($zona->refresh()->ketua_petugas_id);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'zona.ketua', 'entitas_id' => $zona->id]);
    }
}
