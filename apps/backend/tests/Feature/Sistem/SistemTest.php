<?php

namespace Tests\Feature\Sistem;

use App\Modules\Audit\Models\AuditLog;
use Illuminate\Database\QueryException;
use Tests\TestCase;

class SistemTest extends TestCase
{
    public function test_waktu_server_dan_health_tanpa_login(): void
    {
        $this->getJson('/api/v1/waktu-server')->assertOk()
            ->assertJsonPath('data.zona_waktu', 'Asia/Jakarta')
            ->assertJsonStructure(['data' => ['waktu_server', 'epoch_ms', 'ntp_sinkron']]);
        $this->assertStringEndsWith('+07:00', $this->getJson('/api/v1/waktu-server')->json('data.waktu_server'));

        $this->getJson('/api/v1/health')->assertOk()->assertJsonPath('data.database', true);
        $this->getJson('/api/v1/mobile/versi')->assertOk()->assertJsonPath('data.versi_minimum', '1.0.0');
    }

    public function test_rute_tidak_dikenal_memakai_format_error_standar(): void
    {
        $this->assertError($this->getJson('/api/v1/tidak-ada'), 404, 'TIDAK_DITEMUKAN');
    }

    public function test_pengaturan_dibaca_dan_diubah_dengan_validasi(): void
    {
        $this->actingAs($this->buatAdmin());

        $this->getJson('/api/v1/admin/pengaturan')->assertOk()->assertJsonFragment(['kunci' => 'rt.nama']);

        $this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [
            ['kunci' => 'rt.nama', 'nilai' => 'RT 05 / RW 02'],
            ['kunci' => 'jimpitan.nominal_default', 'nilai' => 3000],
        ]])->assertOk()->assertJsonFragment(['kunci' => 'rt.nama', 'nilai' => 'RT 05 / RW 02', 'keterangan' => 'Nama RT yang ditampilkan di aplikasi dan laporan.']);

        $this->assertError($this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [
            ['kunci' => 'jimpitan.nominal_default', 'nilai' => -5],
        ]]), 422, 'VALIDASI_GAGAL');
        $this->assertError($this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [
            ['kunci' => 'kunci.liar', 'nilai' => 'x'],
        ]]), 422, 'VALIDASI_GAGAL');

        $this->assertDatabaseHas('audit_log', ['aksi' => 'pengaturan.ubah', 'entitas_id' => 'rt.nama']);

        // Alamat RT boleh dikosongkan (null/"" dari form) tanpa galat server.
        $this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [['kunci' => 'rt.alamat', 'nilai' => 'Jl. Mawar']]])->assertOk();
        $this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [['kunci' => 'rt.alamat', 'nilai' => null]]])
            ->assertOk()->assertJsonFragment(['kunci' => 'rt.alamat', 'nilai' => '']);
        $this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [['kunci' => 'rt.alamat', 'nilai' => '']]])->assertOk();
    }

    public function test_audit_log_append_only_di_level_database(): void
    {
        $log = AuditLog::create(['aksi' => 'uji']);

        try {
            $log->delete();
            $this->fail('DELETE audit_log seharusnya ditolak.');
        } catch (QueryException $e) {
            $this->assertStringContainsString('append-only', $e->getMessage());
        }
    }

    public function test_audit_log_dapat_difilter(): void
    {
        $admin = $this->buatAdmin();
        $this->actingAs($admin);
        $this->postJson('/api/v1/admin/zona', ['nama' => 'Blok A'])->assertCreated();

        $this->getJson('/api/v1/admin/audit-log?aksi=zona.')->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.aksi', 'zona.buat')
            ->assertJsonPath('data.0.pelaku.id', $admin->id);
    }
}
