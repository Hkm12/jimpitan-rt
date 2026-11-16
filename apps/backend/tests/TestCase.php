<?php

namespace Tests;

use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use Database\Factories\UserFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Testing\TestResponse;

abstract class TestCase extends BaseTestCase
{
    use RefreshDatabase;

    protected const PASSWORD = UserFactory::PASSWORD;

    protected function buatAdmin(array $atribut = []): User
    {
        return User::factory()->superAdmin()->create($atribut);
    }

    protected function buatPetugas(array $atributUser = []): Petugas
    {
        return Petugas::factory()
            ->for(User::factory()->petugas()->state($atributUser))
            ->create()
            ->load('user');
    }

    /** Login Android sungguhan; mengembalikan header untuk request berikutnya. */
    protected function loginMobile(Petugas $petugas, string $deviceId = 'hp-uji-1', bool $paksa = false): array
    {
        $respons = $this->postJson('/api/v1/mobile/auth/login', [
            'username' => $petugas->user->username,
            'password' => self::PASSWORD,
            'device_id' => $deviceId,
            'nama_perangkat' => 'HP Uji',
            'versi_aplikasi' => '1.0.0',
            'paksa' => $paksa,
        ])->assertOk();

        $this->lupakanAutentikasi();

        return [
            'Authorization' => 'Bearer '.$respons->json('data.token'),
            'X-Device-Id' => $deviceId,
        ];
    }

    /** Guard di-cache antar request dalam satu tes; reset agar tiap request diautentikasi ulang. */
    protected function lupakanAutentikasi(): void
    {
        $this->app['auth']->forgetGuards();
    }

    protected function assertError(TestResponse $respons, int $status, string $kode): TestResponse
    {
        return $respons->assertStatus($status)->assertJsonPath('error.kode', $kode);
    }
}
