<?php

namespace Tests\Feature\Notifikasi;

use App\Modules\Notifikasi\Contracts\PengirimPush;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Rumah\Models\Zona;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Pengingat tugas hari-H (keputusan Ilham 2026-12-10): perintah jimpitan:ingatkan-tugas
 * mengirim push hanya kepada petugas yang terjadwal HARI ITU.
 */
class PengingatTugasTest extends TestCase
{
    use MembuatDataOperasional;

    private PengirimPushPalsu $push;

    private Zona $zona;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-12-05 08:00:00'); // Sabtu 08:00
        $this->push = new PengirimPushPalsu;
        $this->app->instance(PengirimPush::class, $this->push);
        $this->zona = Zona::factory()->create(['nama' => 'Gang Wetan', 'urutan' => 1]);
    }

    private function petugasDenganToken(string $nama, string $device): Petugas
    {
        $p = $this->buatPetugas(['nama' => $nama]);
        $p->forceFill(['zona_id' => $this->zona->id])->save();
        $header = $this->loginMobile($p, $device);
        $this->withHeaders($header)->postJson('/api/v1/mobile/notifikasi/token', ['fcm_token' => "token-{$device}"])->assertOk();
        $this->lupakanAutentikasi();

        return $p;
    }

    public function test_pengingat_hanya_untuk_petugas_yang_bertugas_hari_ini(): void
    {
        $hakim = $this->petugasDenganToken('Hakim', 'hp-hakim');
        $raka = $this->petugasDenganToken('Raka', 'hp-raka');
        $this->siapkanTugas($hakim, '2026-12-05', $this->zona->id); // hari ini
        $this->siapkanTugas($raka, '2026-12-12', $this->zona->id);  // Sabtu depan

        $this->push->panggilan = []; // abaikan push "jadwal dibuat" dari penyiapan data
        $this->artisan('jimpitan:ingatkan-tugas')->assertExitCode(0);

        $this->assertCount(1, $this->push->panggilan);
        $panggilan = $this->push->panggilan[0];
        $this->assertSame('token-hp-hakim', $panggilan['perangkat']->fcm_token);
        $this->assertSame('Pengingat tugas jimpitan hari ini', $panggilan['judul']);
        $this->assertSame('pengingat_tugas', $panggilan['data']['jenis']);
    }

    public function test_tidak_ada_jadwal_hari_ini_tidak_ada_push(): void
    {
        $raka = $this->petugasDenganToken('Raka', 'hp-raka');
        $this->siapkanTugas($raka, '2026-12-12', $this->zona->id);

        $this->push->panggilan = [];
        $this->artisan('jimpitan:ingatkan-tugas')->assertExitCode(0);
        $this->assertSame([], $this->push->panggilan);
    }
}
