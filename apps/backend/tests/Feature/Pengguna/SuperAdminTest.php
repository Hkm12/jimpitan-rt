<?php

namespace Tests\Feature\Pengguna;

use App\Modules\Pengguna\Actions\UbahStatusSuperAdminAction;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SuperAdminTest extends TestCase
{
    public function test_membuat_super_admin_baru_wajib_ganti_password(): void
    {
        $this->actingAs($this->buatAdmin());

        $this->postJson('/api/v1/admin/admin-pengguna', [
            'nama' => 'Bendahara', 'username' => 'Bendahara', 'password' => 'Rahasia123',
        ])->assertCreated()
            ->assertJsonPath('data.username', 'bendahara')
            ->assertJsonPath('data.wajib_ganti_password', true);

        $this->assertDatabaseHas('audit_log', ['aksi' => 'super_admin.buat']);
    }

    public function test_username_unik_tanpa_peka_huruf_besar(): void
    {
        $this->actingAs($this->buatAdmin(['username' => 'ketua']));

        $this->assertError($this->postJson('/api/v1/admin/admin-pengguna', [
            'nama' => 'X', 'username' => 'KETUA', 'password' => 'Rahasia123',
        ]), 422, 'VALIDASI_GAGAL')->assertJsonPath('error.detail.username.0', 'username sudah dipakai.');
    }

    public function test_tidak_boleh_menonaktifkan_diri_sendiri(): void
    {
        $admin = $this->buatAdmin();
        $this->buatAdmin();
        $this->actingAs($admin);

        $this->assertError($this->putJson("/api/v1/admin/admin-pengguna/{$admin->id}", ['aktif' => false]), 409, 'TIDAK_BOLEH_DIRI_SENDIRI');
        $this->assertError($this->deleteJson("/api/v1/admin/admin-pengguna/{$admin->id}"), 409, 'TIDAK_BOLEH_DIRI_SENDIRI');
    }

    public function test_admin_dapat_menonaktifkan_admin_lain_dan_aksesnya_dicabut(): void
    {
        $admin = $this->buatAdmin();
        $lain = $this->buatAdmin();
        $lain->createToken('uji');
        $this->actingAs($admin);

        $this->putJson("/api/v1/admin/admin-pengguna/{$lain->id}", ['aktif' => false])
            ->assertOk()->assertJsonPath('data.aktif', false);
        $this->assertSame(0, $lain->tokens()->count());
    }

    public function test_penjaga_menolak_jika_tidak_ada_super_admin_aktif_lain(): void
    {
        // Lewat API kondisi ini tidak tercapai (pelaku selalu admin aktif lain), tetapi aturan
        // tetap dijaga di Action sebagai pertahanan berlapis (R-29).
        $satuSatunya = $this->buatAdmin();
        $nonaktif = $this->buatAdmin(['aktif' => false]);

        $this->expectExceptionMessage('Minimal harus ada satu Super Admin aktif.');
        DB::transaction(fn () => app(UbahStatusSuperAdminAction::class)->pastikanBoleh($satuSatunya, $nonaktif));
    }

    public function test_rute_admin_pengguna_tidak_menerima_id_petugas(): void
    {
        $this->actingAs($this->buatAdmin());
        $petugas = $this->buatPetugas();

        $this->assertError($this->getJson("/api/v1/admin/admin-pengguna/{$petugas->user_id}"), 404, 'TIDAK_DITEMUKAN');
        $this->assertError($this->getJson('/api/v1/admin/admin-pengguna/bukan-uuid'), 404, 'TIDAK_DITEMUKAN');
    }
}
