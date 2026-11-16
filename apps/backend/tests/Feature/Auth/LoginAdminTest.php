<?php

namespace Tests\Feature\Auth;

use App\Modules\Audit\Models\AuditLog;
use Tests\TestCase;

class LoginAdminTest extends TestCase
{
    private function login(string $username, string $password = self::PASSWORD)
    {
        return $this->withHeader('Referer', 'http://localhost')
            ->postJson('/api/v1/admin/auth/login', ['username' => $username, 'password' => $password]);
    }

    public function test_super_admin_dapat_login_dan_melihat_profil(): void
    {
        $admin = $this->buatAdmin(['username' => 'ketua']);

        $this->login('KETUA')->assertOk()
            ->assertJsonPath('data.username', 'ketua')
            ->assertJsonPath('data.peran', 'super_admin');

        $this->getJson('/api/v1/admin/auth/saya')->assertOk()->assertJsonPath('data.id', $admin->id);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'auth.login', 'user_id' => $admin->id]);
    }

    public function test_password_salah_ditolak_dan_dicatat(): void
    {
        $this->buatAdmin(['username' => 'ketua']);

        $this->assertError($this->login('ketua', 'salah'), 401, 'LOGIN_GAGAL');
        $this->assertError($this->login('tidak-ada'), 401, 'LOGIN_GAGAL');
        $this->assertSame(2, AuditLog::query()->where('aksi', 'auth.login_gagal')->count());
    }

    public function test_petugas_tidak_boleh_login_ke_web_admin(): void
    {
        $petugas = $this->buatPetugas();

        $this->assertError($this->login($petugas->user->username), 403, 'PERAN_TIDAK_SESUAI');
    }

    public function test_akun_nonaktif_ditolak(): void
    {
        $this->buatAdmin(['username' => 'lama', 'aktif' => false]);

        $this->assertError($this->login('lama'), 403, 'AKUN_NONAKTIF');
    }

    public function test_login_dibatasi_setelah_terlalu_banyak_percobaan(): void
    {
        $this->buatAdmin(['username' => 'ketua']);

        for ($i = 0; $i < 5; $i++) {
            $this->login('ketua', 'salah')->assertStatus(401);
        }

        $this->assertError($this->login('ketua'), 429, 'TERLALU_BANYAK_PERMINTAAN');
    }

    public function test_tanpa_login_ditolak(): void
    {
        $this->assertError($this->getJson('/api/v1/admin/rumah'), 401, 'TIDAK_TERAUTENTIKASI');
    }

    public function test_wajib_ganti_password_sebelum_memakai_fitur(): void
    {
        $admin = $this->buatAdmin(['wajib_ganti_password' => true]);
        $this->actingAs($admin);

        $this->assertError($this->getJson('/api/v1/admin/rumah'), 403, 'WAJIB_GANTI_PASSWORD');
        $this->getJson('/api/v1/admin/auth/saya')->assertOk()->assertJsonPath('data.wajib_ganti_password', true);

        $this->putJson('/api/v1/admin/auth/password', [
            'password_lama' => self::PASSWORD,
            'password_baru' => 'PasswordBaru1',
            'password_baru_confirmation' => 'PasswordBaru1',
        ])->assertOk()->assertJsonPath('data.wajib_ganti_password', false);

        $this->getJson('/api/v1/admin/rumah')->assertOk();
    }

    public function test_ganti_password_memvalidasi_password_lama_dan_kekuatan(): void
    {
        $this->actingAs($this->buatAdmin());

        $this->assertError($this->putJson('/api/v1/admin/auth/password', [
            'password_lama' => 'salah-total1',
            'password_baru' => 'PasswordBaru1',
            'password_baru_confirmation' => 'PasswordBaru1',
        ]), 422, 'VALIDASI_GAGAL')->assertJsonPath('error.detail.password_lama.0', 'Password lama tidak sesuai.');

        $this->assertError($this->putJson('/api/v1/admin/auth/password', [
            'password_lama' => self::PASSWORD,
            'password_baru' => 'pendek',
            'password_baru_confirmation' => 'pendek',
        ]), 422, 'VALIDASI_GAGAL')->assertJsonValidationErrorFor('password_baru', 'error.detail');
    }
}
