<?php

namespace Tests\Feature\Notifikasi;

use App\Modules\Notifikasi\Contracts\PengirimPush;
use App\Modules\Notifikasi\Services\PengirimFcm;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Illuminate\Http\Client\Request as PermintaanHttp;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/** Pengirim push palsu: mencatat panggilan, selalu mengaku aktif. */
final class PengirimPushPalsu implements PengirimPush
{
    /** @var array<int, array{perangkat: Perangkat, judul: string, isi: string, data: array<string, string>}> */
    public array $panggilan = [];

    public function aktif(): bool
    {
        return true;
    }

    public function kirimKePerangkat(Perangkat $perangkat, string $judul, string $isi, array $data = []): bool
    {
        $this->panggilan[] = ['perangkat' => $perangkat, 'judul' => $judul, 'isi' => $isi, 'data' => $data];

        return true;
    }
}

class NotifikasiTest extends TestCase
{
    use MembuatDataOperasional;

    public function test_token_fcm_tersimpan_ke_perangkat_dan_bisa_dicabut(): void
    {
        $petugas = $this->buatPetugas();
        $header = $this->loginMobile($petugas, 'hp-1');

        $this->withHeaders($header)->postJson('/api/v1/mobile/notifikasi/token', ['fcm_token' => 'token-fcm-uji'])
            ->assertOk()->assertJsonPath('data.tersimpan', true);
        $this->assertDatabaseHas('perangkat', ['device_id' => 'hp-1', 'fcm_token' => 'token-fcm-uji']);
        $this->assertNotNull(Perangkat::query()->where('device_id', 'hp-1')->value('fcm_token_at'));

        // Token berubah (refresh dari Firebase) menimpa yang lama.
        $this->withHeaders($header)->postJson('/api/v1/mobile/notifikasi/token', ['fcm_token' => 'token-fcm-baru'])
            ->assertOk();
        $this->assertSame('token-fcm-baru', Perangkat::query()->where('device_id', 'hp-1')->value('fcm_token'));

        $this->withHeaders($header)->deleteJson('/api/v1/mobile/notifikasi/token')->assertOk();
        $this->assertNull(Perangkat::query()->where('device_id', 'hp-1')->value('fcm_token'));
    }

    public function test_token_fcm_wajib_login_dan_token_sanctum_valid(): void
    {
        $this->assertError($this->postJson('/api/v1/mobile/notifikasi/token', ['fcm_token' => 'x']), 401, 'TIDAK_TERAUTENTIKASI');
    }

    public function test_token_fcm_ditolak_bila_kosong(): void
    {
        $header = $this->loginMobile($this->buatPetugas(), 'hp-1');

        $this->assertError(
            $this->withHeaders($header)->postJson('/api/v1/mobile/notifikasi/token', ['fcm_token' => '']),
            422,
            'VALIDASI_GAGAL',
        );
    }

    public function test_buat_jadwal_tanpa_kredensial_fcm_tetap_berhasil_tanpa_panggilan_http(): void
    {
        Http::fake();
        $this->bekukanWaktu();
        $this->actingAs($this->admin = $this->buatAdmin());
        $this->artisan('jimpitan:buat-periode');
        $periode = PeriodeJimpitan::query()->where('kode', '2026-W47')->sole();
        $petugas = $this->buatPetugas();
        $header = $this->loginMobile($petugas, 'hp-1');
        $this->withHeaders($header)->postJson('/api/v1/mobile/notifikasi/token', ['fcm_token' => 'token-fcm-uji'])->assertOk();
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        // FCM belum dikonfigurasi (env pengujian kosong): jadwal tetap dibuat, tidak ada
        // panggilan HTTP keluar sama sekali.
        $this->postJson('/api/v1/admin/jadwal', [
            'periode_id' => $periode->id, 'petugas_id' => $petugas->id, 'tanggal_tugas' => '2026-11-18',
        ])->assertCreated();
        Http::assertNothingSent();
    }

    public function test_buat_dan_ubah_jadwal_memanggil_pengirim_push_ke_perangkat_petugas(): void
    {
        $palsu = new PengirimPushPalsu;
        $this->app->instance(PengirimPush::class, $palsu);

        $this->bekukanWaktu();
        $this->actingAs($this->admin = $this->buatAdmin());
        $this->artisan('jimpitan:buat-periode');
        $periode = PeriodeJimpitan::query()->where('kode', '2026-W47')->sole();

        $petugas = $this->buatPetugas();
        $header = $this->loginMobile($petugas, 'hp-1');
        $this->withHeaders($header)->postJson('/api/v1/mobile/notifikasi/token', ['fcm_token' => 'token-fcm-uji'])->assertOk();
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        $jadwalId = $this->postJson('/api/v1/admin/jadwal', [
            'periode_id' => $periode->id, 'petugas_id' => $petugas->id,
            'tanggal_tugas' => '2026-11-18', 'jam_mulai' => '19:00',
        ])->assertCreated()->json('data.id');

        $this->assertCount(1, $palsu->panggilan);
        $panggilan = $palsu->panggilan[0];
        $this->assertSame('hp-1', $panggilan['perangkat']->device_id);
        $this->assertSame('Jadwal jimpitan baru', $panggilan['judul']);
        $this->assertStringContainsString('18 November 2026', $panggilan['isi']);
        $this->assertSame($jadwalId, $panggilan['data']['jadwal_id']);
        $this->assertSame('2026-11-18', $panggilan['data']['tanggal_tugas']);
        $this->assertNotSame('', $panggilan['data']['tugas_id']);

        $this->putJson("/api/v1/admin/jadwal/{$jadwalId}", ['jam_mulai' => '20:00'])->assertOk();

        $this->assertCount(2, $palsu->panggilan);
        $this->assertSame('Jadwal jimpitan diubah', $palsu->panggilan[1]['judul']);
        $this->assertStringContainsString('20:00', $palsu->panggilan[1]['isi']);
    }

    public function test_petugas_tanpa_token_fcm_tidak_dikirimi(): void
    {
        $palsu = new PengirimPushPalsu;
        $this->app->instance(PengirimPush::class, $palsu);

        $this->bekukanWaktu();
        $this->actingAs($this->admin = $this->buatAdmin());
        $this->artisan('jimpitan:buat-periode');
        $periode = PeriodeJimpitan::query()->where('kode', '2026-W47')->sole();

        $this->postJson('/api/v1/admin/jadwal', [
            'periode_id' => $periode->id, 'petugas_id' => $this->buatPetugas()->id, 'tanggal_tugas' => '2026-11-18',
        ])->assertCreated();

        $this->assertCount(0, $palsu->panggilan);
    }

    public function test_pengirim_fcm_dilewati_dengan_aman_tanpa_kredensial(): void
    {
        Http::fake();
        $perangkat = Perangkat::query()->create([
            'user_id' => $this->buatPetugas()->user_id,
            'device_id' => 'hp-1',
            'fcm_token' => 'token-fcm-uji',
        ]);

        $pengirim = new PengirimFcm;
        $this->assertFalse($pengirim->aktif());
        $this->assertFalse($pengirim->kirimKePerangkat($perangkat, 'Judul', 'Isi'));
        Http::assertNothingSent();
    }

    public function test_pengirim_fcm_mengirim_payload_http_v1_yang_benar(): void
    {
        // Service account uji: kunci RSA sungguhan dibuat khusus tes ini (bukan kredensial asli).
        $kunci = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        openssl_pkey_export($kunci, $pem);
        $berkas = tempnam(sys_get_temp_dir(), 'fcm-uji-').'.json';
        file_put_contents($berkas, (string) json_encode([
            'type' => 'service_account',
            'project_id' => 'proyek-uji',
            'private_key' => $pem,
            'client_email' => 'uji@proyek-uji.iam.gserviceaccount.com',
        ]));
        Config::set('jimpitan.fcm.proyek_id', 'proyek-uji');
        Config::set('jimpitan.fcm.kredensial', $berkas);

        Http::fake([
            'oauth2.googleapis.com/*' => Http::response(['access_token' => 'token-akses-uji', 'expires_in' => 3600]),
            'fcm.googleapis.com/*' => Http::response(['name' => 'projects/proyek-uji/messages/1']),
        ]);

        $perangkat = Perangkat::query()->create([
            'user_id' => $this->buatPetugas()->user_id,
            'device_id' => 'hp-1',
            'fcm_token' => 'token-fcm-uji',
        ]);

        $pengirim = new PengirimFcm;
        $this->assertTrue($pengirim->aktif());
        $this->assertTrue($pengirim->kirimKePerangkat($perangkat, 'Jadwal jimpitan baru', 'Isi notifikasi', [
            'jenis' => 'jadwal', 'jadwal_id' => 'j1',
        ]));

        Http::assertSent(function (PermintaanHttp $req) {
            if (! str_starts_with($req->url(), 'https://fcm.googleapis.com/v1/projects/proyek-uji/messages:send')) {
                return false;
            }
            $pesan = $req->data()['message'] ?? [];

            return ($pesan['token'] ?? null) === 'token-fcm-uji'
                && ($pesan['notification']['title'] ?? null) === 'Jadwal jimpitan baru'
                && ($pesan['notification']['body'] ?? null) === 'Isi notifikasi'
                && ($pesan['data']['jadwal_id'] ?? null) === 'j1'
                && ($pesan['android']['notification']['channel_id'] ?? null) === PengirimFcm::CHANNEL_ID
                && $req->hasHeader('Authorization', 'Bearer token-akses-uji');
        });

        @unlink($berkas);
    }
}
