<?php

namespace Tests\Feature\Sinkronisasi;

use App\Modules\Rumah\Models\Rumah;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class PullTest extends TestCase
{
    use MembuatDataOperasional;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
    }

    private function pull(array $header, ?string $cursor = null)
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($header)->getJson('/api/v1/mobile/sync/pull'.($cursor ? '?cursor='.urlencode($cursor) : ''))->assertOk();
    }

    public function test_snapshot_penuh_berisi_data_master_dan_tugas_milik_sendiri(): void
    {
        $saya = $this->buatPetugas();
        $lain = $this->buatPetugas();
        ['tugas' => $tugasSaya] = $this->siapkanTugas($saya);
        $this->siapkanTugas($lain);
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr(['no_hp' => '08123']);
        Rumah::factory()->tidakAktif()->create();

        $data = $this->pull($this->loginMobile($saya))
            ->assertJsonPath('data.snapshot_penuh', true)
            ->assertJsonCount(1, 'data.tugas')
            ->assertJsonPath('data.tugas.0.id', $tugasSaya->id)
            ->assertJsonCount(1, 'data.jadwal')
            ->json('data');

        $rumahAktif = collect($data['rumah'])->firstWhere('id', $rumah->id);
        $this->assertFalse($rumahAktif['dihapus']);
        $this->assertArrayNotHasKey('no_hp', $rumahAktif); // minimisasi data (A-07)
        $this->assertCount(1, collect($data['rumah'])->where('dihapus', true));
        $this->assertSame($qr->isiQr(), collect($data['qr'])->firstWhere('rumah_id', $rumah->id)['isi_qr']);
        $this->assertSame('2026-W47', $data['periode'][0]['kode']);
    }

    public function test_pull_inkremental_hanya_mengirim_perubahan(): void
    {
        $petugas = $this->buatPetugas();
        $this->siapkanTugas($petugas);
        ['rumah' => $rumah] = $this->buatRumahDenganQr();
        $header = $this->loginMobile($petugas);

        // Cursor sengaja mundur 60 detik (jeda aman), jadi beri jarak waktu antara data awal dan pull pertama.
        $this->travel(5)->minutes();
        $cursor = $this->pull($header)->json('data.cursor');

        $this->travel(5)->minutes();
        $this->pull($header, $cursor)
            ->assertJsonPath('data.snapshot_penuh', false)
            ->assertJsonCount(0, 'data.rumah')
            ->assertJsonCount(0, 'data.tugas');

        $this->travel(5)->minutes();
        $rumah->update(['alamat' => 'Alamat baru']);
        $rumah->delete();
        $this->pull($header, $cursor)
            ->assertJsonCount(1, 'data.rumah')
            ->assertJsonPath('data.rumah.0.dihapus', true);
    }

    public function test_qr_yang_dicabut_dikirim_sebagai_tombstone_tanpa_token(): void
    {
        $petugas = $this->buatPetugas();
        ['qr' => $qr] = $this->buatRumahDenganQr();
        $header = $this->loginMobile($petugas);
        $this->travel(5)->minutes();
        $cursor = $this->pull($header)->json('data.cursor');

        $this->travel(5)->minutes();
        $this->actingAs($this->admin)->postJson("/api/v1/admin/qr/{$qr->id}/cabut", ['alasan' => 'Hilang'])->assertOk();

        $this->pull($header, $cursor)
            ->assertJsonPath('data.qr.0.id', $qr->id)
            ->assertJsonPath('data.qr.0.dihapus', true)
            ->assertJsonPath('data.qr.0.isi_qr', null);
    }

    public function test_pencatatan_petugas_lain_hanya_berupa_penanda(): void
    {
        $saya = $this->buatPetugas();
        $lain = $this->buatPetugas();
        ['jadwal' => $jadwalLain, 'tugas' => $tugasLain] = $this->siapkanTugas($lain);
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();
        $headerLain = $this->loginMobile($lain, 'hp-lain');
        $this->absenMasuk($headerLain, $jadwalLain);
        $this->push($headerLain, [$this->itemPencatatan($tugasLain, $rumah, $qr)]);

        $pencatatan = $this->pull($this->loginMobile($saya, 'hp-saya'))->json('data.pencatatan');

        $this->assertCount(1, $pencatatan);
        $this->assertFalse($pencatatan[0]['milik_saya']);
        $this->assertSame($rumah->id, $pencatatan[0]['rumah_id']);
        $this->assertArrayNotHasKey('nominal_diterima', $pencatatan[0]);
    }
}
