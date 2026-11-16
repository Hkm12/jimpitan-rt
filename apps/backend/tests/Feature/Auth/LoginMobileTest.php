<?php

namespace Tests\Feature\Auth;

use App\Modules\Pengaturan\Models\Pengaturan;
use App\Modules\Pengguna\Models\Perangkat;
use Tests\TestCase;

class LoginMobileTest extends TestCase
{
    public function test_petugas_login_mendapat_token_dan_perangkat_terdaftar(): void
    {
        $petugas = $this->buatPetugas();
        $header = $this->loginMobile($petugas, 'hp-1');

        $this->withHeaders($header)->getJson('/api/v1/mobile/auth/saya')->assertOk()
            ->assertJsonPath('data.peran', 'petugas')
            ->assertJsonPath('data.petugas.kode_petugas', $petugas->kode_petugas);

        $this->assertDatabaseHas('perangkat', ['user_id' => $petugas->user_id, 'device_id' => 'hp-1', 'dicabut_at' => null]);
    }

    public function test_super_admin_tidak_boleh_login_android(): void
    {
        $admin = $this->buatAdmin();

        $this->assertError($this->postJson('/api/v1/mobile/auth/login', [
            'username' => $admin->username, 'password' => self::PASSWORD, 'device_id' => 'hp-1',
        ]), 403, 'PERAN_TIDAK_SESUAI');
    }

    public function test_token_petugas_tidak_bisa_mengakses_rute_admin(): void
    {
        $header = $this->loginMobile($this->buatPetugas());

        $this->assertError($this->withHeaders($header)->getJson('/api/v1/admin/rumah'), 403, 'PERAN_TIDAK_SESUAI');
    }

    public function test_sesi_admin_tidak_bisa_mengakses_rute_mobile(): void
    {
        $this->actingAs($this->buatAdmin());

        $this->assertError($this->getJson('/api/v1/mobile/auth/saya'), 403, 'PERAN_TIDAK_SESUAI');
    }

    public function test_header_device_id_harus_cocok(): void
    {
        $header = $this->loginMobile($this->buatPetugas(), 'hp-1');
        $header['X-Device-Id'] = 'hp-lain';

        $this->assertError($this->withHeaders($header)->getJson('/api/v1/mobile/auth/saya'), 401, 'TOKEN_DICABUT');
    }

    public function test_login_di_perangkat_kedua_perlu_konfirmasi_dan_mencabut_perangkat_lama(): void
    {
        $petugas = $this->buatPetugas();
        $headerLama = $this->loginMobile($petugas, 'hp-1');

        $this->assertError($this->postJson('/api/v1/mobile/auth/login', [
            'username' => $petugas->user->username, 'password' => self::PASSWORD, 'device_id' => 'hp-2',
        ]), 409, 'PERANGKAT_LAIN_AKTIF');

        $headerBaru = $this->loginMobile($petugas, 'hp-2', paksa: true);

        $this->withHeaders($headerBaru)->getJson('/api/v1/mobile/auth/saya')->assertOk();
        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($headerLama)->getJson('/api/v1/mobile/auth/saya'), 401, 'TIDAK_TERAUTENTIKASI');
        $this->assertNotNull(Perangkat::query()->where('device_id', 'hp-1')->value('dicabut_at'));
    }

    public function test_login_ulang_di_perangkat_yang_sama_tidak_perlu_konfirmasi(): void
    {
        $petugas = $this->buatPetugas();
        $this->loginMobile($petugas, 'hp-1');
        $this->loginMobile($petugas, 'hp-1');

        $this->assertSame(1, $petugas->user->tokens()->count());
    }

    public function test_logout_mencabut_token(): void
    {
        $header = $this->loginMobile($this->buatPetugas());

        $this->withHeaders($header)->postJson('/api/v1/mobile/auth/logout')->assertNoContent();
        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($header)->getJson('/api/v1/mobile/auth/saya'), 401, 'TIDAK_TERAUTENTIKASI');
    }

    public function test_versi_aplikasi_usang_ditolak(): void
    {
        Pengaturan::create(['kunci' => 'mobile.versi_minimum', 'nilai' => '1.2.0']);
        $petugas = $this->buatPetugas();

        $this->assertError($this->postJson('/api/v1/mobile/auth/login', [
            'username' => $petugas->user->username, 'password' => self::PASSWORD,
            'device_id' => 'hp-1', 'versi_aplikasi' => '1.1.9',
        ]), 426, 'VERSI_APLIKASI_USANG')->assertJsonPath('error.detail.versi_minimum', '1.2.0');
    }

    public function test_ganti_password_mobile_mempertahankan_token_saat_ini(): void
    {
        $petugas = $this->buatPetugas(['wajib_ganti_password' => true]);
        $header = $this->loginMobile($petugas);

        $this->withHeaders($header)->putJson('/api/v1/mobile/auth/password', [
            'password_lama' => self::PASSWORD,
            'password_baru' => 'PasswordBaru1',
            'password_baru_confirmation' => 'PasswordBaru1',
        ])->assertOk()->assertJsonPath('data.wajib_ganti_password', false);

        $this->lupakanAutentikasi();
        $this->withHeaders($header)->getJson('/api/v1/mobile/auth/saya')->assertOk();
    }
}
