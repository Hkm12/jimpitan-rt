<?php

namespace Tests\Feature\QrRumah;

use App\Modules\Audit\Models\AuditLog;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Database\QueryException;
use Tests\TestCase;

class QrRumahTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs($this->buatAdmin());
    }

    public function test_token_qr_acak_dengan_format_yang_benar(): void
    {
        $rumah = Rumah::factory()->create();

        $isi = $this->postJson("/api/v1/admin/rumah/{$rumah->id}/qr")->assertCreated()
            ->assertJsonPath('data.versi', 1)->assertJsonPath('data.status', 'aktif')
            ->json('data.isi_qr');

        $this->assertMatchesRegularExpression('/^JRT1:[A-Za-z0-9_-]{43}$/', $isi);
    }

    public function test_mengganti_qr_mencabut_qr_lama(): void
    {
        $rumah = Rumah::factory()->create();
        $lama = $this->postJson("/api/v1/admin/rumah/{$rumah->id}/qr")->json('data');
        $baru = $this->postJson("/api/v1/admin/rumah/{$rumah->id}/qr", ['alasan' => 'Stiker rusak'])->assertCreated()->json('data');

        $this->assertSame(2, $baru['versi']);
        $this->assertNotSame($lama['isi_qr'], $baru['isi_qr']);

        $this->getJson("/api/v1/admin/rumah/{$rumah->id}/qr")->assertOk()
            ->assertJsonPath('data.0.status', 'aktif')
            ->assertJsonPath('data.1.status', 'dicabut')
            ->assertJsonPath('data.1.alasan_cabut', 'Stiker rusak')
            ->assertJsonPath('data.1.isi_qr', null);
    }

    public function test_database_menolak_dua_qr_aktif_untuk_satu_rumah(): void
    {
        $rumah = Rumah::factory()->create();
        $this->postJson("/api/v1/admin/rumah/{$rumah->id}/qr")->assertCreated();

        $this->expectException(QueryException::class);
        QrRumah::create([
            'rumah_id' => $rumah->id, 'token' => str_repeat('x', 43), 'status' => 'aktif',
            'dibuat_oleh' => auth()->id(),
        ]);
    }

    public function test_cabut_qr_wajib_alasan(): void
    {
        $rumah = Rumah::factory()->create();
        $qr = $this->postJson("/api/v1/admin/rumah/{$rumah->id}/qr")->json('data');

        $this->assertError($this->postJson("/api/v1/admin/qr/{$qr['id']}/cabut"), 422, 'VALIDASI_GAGAL');
        $this->postJson("/api/v1/admin/qr/{$qr['id']}/cabut", ['alasan' => 'Disalin orang'])->assertOk()
            ->assertJsonPath('data.status', 'dicabut');
        $this->assertError($this->postJson("/api/v1/admin/qr/{$qr['id']}/cabut", ['alasan' => 'lagi']), 409, 'QR_SUDAH_DICABUT');
    }

    public function test_rumah_tidak_aktif_tidak_bisa_dibuatkan_qr(): void
    {
        $rumah = Rumah::factory()->tidakAktif()->create();

        $this->assertError($this->postJson("/api/v1/admin/rumah/{$rumah->id}/qr"), 409, 'RUMAH_TIDAK_AKTIF');
    }

    public function test_buat_massal_hanya_untuk_rumah_tanpa_qr_aktif(): void
    {
        $sudahPunya = Rumah::factory()->create();
        $this->postJson("/api/v1/admin/rumah/{$sudahPunya->id}/qr")->assertCreated();
        Rumah::factory()->count(3)->create();
        Rumah::factory()->tidakAktif()->create();

        $this->postJson('/api/v1/admin/qr/buat-massal')->assertCreated()->assertJsonPath('data.jumlah_dibuat', 3);
        $this->postJson('/api/v1/admin/qr/buat-massal')->assertCreated()->assertJsonPath('data.jumlah_dibuat', 0);
        $this->assertSame(4, QrRumah::query()->where('status', 'aktif')->distinct('token')->count('token'));
    }

    public function test_token_qr_tidak_masuk_audit_log(): void
    {
        $rumah = Rumah::factory()->create();
        $isi = $this->postJson("/api/v1/admin/rumah/{$rumah->id}/qr")->json('data.isi_qr');
        $token = substr($isi, 5);

        $this->assertDatabaseHas('audit_log', ['aksi' => 'qr.buat']);
        $this->assertDatabaseMissing('audit_log', ['data_baru->token' => $token]);
        $this->assertStringNotContainsString($token, json_encode(AuditLog::all()->toArray()));
    }
}
