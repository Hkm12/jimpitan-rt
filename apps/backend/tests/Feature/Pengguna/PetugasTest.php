<?php

namespace Tests\Feature\Pengguna;

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Rumah\Models\Zona;
use Tests\TestCase;

class PetugasTest extends TestCase
{
    public function test_membuat_petugas_dengan_kode_otomatis(): void
    {
        $this->actingAs($this->buatAdmin());

        $this->postJson('/api/v1/admin/petugas', ['nama' => 'Budi', 'username' => 'budi', 'password' => 'Rahasia123'])
            ->assertCreated()->assertJsonPath('data.kode_petugas', 'P001')->assertJsonPath('data.wajib_ganti_password', true);
        $this->postJson('/api/v1/admin/petugas', ['nama' => 'Siti', 'username' => 'siti', 'password' => 'Rahasia123'])
            ->assertCreated()->assertJsonPath('data.kode_petugas', 'P002');

        $this->getJson('/api/v1/admin/petugas?cari=sit')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('meta.total', 1);
    }

    public function test_petugas_baru_bisa_login_android_lalu_wajib_ganti_password(): void
    {
        $this->actingAs($this->buatAdmin());
        $this->postJson('/api/v1/admin/petugas', ['nama' => 'Budi', 'username' => 'budi', 'password' => 'Rahasia123'])->assertCreated();
        $this->lupakanAutentikasi();

        $login = $this->postJson('/api/v1/mobile/auth/login', [
            'username' => 'budi', 'password' => 'Rahasia123', 'device_id' => 'hp-1',
        ])->assertOk()->assertJsonPath('data.pengguna.wajib_ganti_password', true);

        $this->assertNotEmpty($login->json('data.token'));
    }

    public function test_menonaktifkan_petugas_mencabut_perangkat(): void
    {
        $admin = $this->buatAdmin();
        $petugas = $this->buatPetugas();
        $header = $this->loginMobile($petugas);

        $this->actingAs($admin)->putJson("/api/v1/admin/petugas/{$petugas->id}", ['aktif' => false])
            ->assertOk()->assertJsonPath('data.aktif', false);

        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($header)->getJson('/api/v1/mobile/auth/saya'), 401, 'TIDAK_TERAUTENTIKASI');
        $this->assertSame(0, Perangkat::query()->aktif()->count());
    }

    public function test_reset_password_mewajibkan_ganti_password_dan_mencabut_token(): void
    {
        $admin = $this->buatAdmin();
        $petugas = $this->buatPetugas();
        $this->loginMobile($petugas);

        $this->actingAs($admin)->postJson("/api/v1/admin/petugas/{$petugas->id}/reset-password", ['password_baru' => 'Sementara1'])
            ->assertOk()->assertJsonPath('data.wajib_ganti_password', true);

        $this->assertSame(0, $petugas->user->tokens()->count());
        $this->assertDatabaseHas('audit_log', ['aksi' => 'pengguna.reset_password', 'entitas_id' => $petugas->user_id]);
    }

    public function test_admin_dapat_melihat_dan_mencabut_perangkat(): void
    {
        $admin = $this->buatAdmin();
        $petugas = $this->buatPetugas();
        $header = $this->loginMobile($petugas, 'hp-1');

        $this->actingAs($admin);
        $perangkat = $this->getJson("/api/v1/admin/petugas/{$petugas->id}/perangkat")->assertOk()
            ->assertJsonPath('data.0.device_id', 'hp-1')->json('data.0');

        $this->postJson("/api/v1/admin/perangkat/{$perangkat['id']}/cabut")->assertOk()->assertJsonPath('data.aktif', false);

        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($header)->getJson('/api/v1/mobile/auth/saya'), 401, 'TIDAK_TERAUTENTIKASI');
    }

    public function test_admin_memindah_zona_petugas_tersimpan_dan_teraudit(): void
    {
        $admin = $this->buatAdmin();
        $zonaA = Zona::factory()->create(['nama' => 'Gang Wetan']);
        $zonaB = Zona::factory()->create(['nama' => 'Gang Kulon']);
        $petugas = $this->buatPetugas();
        $petugas->forceFill(['zona_id' => $zonaA->id])->save();

        $this->actingAs($admin)->putJson("/api/v1/admin/petugas/{$petugas->id}", ['zona_id' => $zonaB->id])
            ->assertOk()
            ->assertJsonPath('data.zona.id', $zonaB->id)
            ->assertJsonPath('data.zona.nama', 'Gang Kulon')
            ->assertJsonPath('data.ketua_zona', null);

        $this->assertSame($zonaB->id, $petugas->refresh()->zona_id);

        // Perpindahan tercatat di audit_log aksi petugas.ubah dengan zona lama → baru.
        $log = AuditLog::query()
            ->where('aksi', 'petugas.ubah')
            ->where('entitas_id', $petugas->id)
            ->latest('created_at')
            ->first();
        $this->assertNotNull($log);
        $this->assertSame($zonaA->id, $log->data_lama['zona_id'] ?? null);
        $this->assertSame($zonaB->id, $log->data_baru['zona_id'] ?? null);
    }

    public function test_admin_melepas_zona_petugas_ke_null(): void
    {
        $admin = $this->buatAdmin();
        $zonaA = Zona::factory()->create(['nama' => 'Gang Wetan']);
        $petugas = $this->buatPetugas();
        $petugas->forceFill(['zona_id' => $zonaA->id])->save();

        $this->actingAs($admin)->putJson("/api/v1/admin/petugas/{$petugas->id}", ['zona_id' => null])
            ->assertOk()->assertJsonPath('data.zona', null);
        $this->assertNull($petugas->refresh()->zona_id);
    }

    public function test_hapus_petugas_soft_delete(): void
    {
        $this->actingAs($this->buatAdmin());
        $petugas = $this->buatPetugas();

        $this->deleteJson("/api/v1/admin/petugas/{$petugas->id}")->assertNoContent();
        $this->assertSoftDeleted('petugas', ['id' => $petugas->id]);
        $this->assertSoftDeleted('users', ['id' => $petugas->user_id]);
    }
}
