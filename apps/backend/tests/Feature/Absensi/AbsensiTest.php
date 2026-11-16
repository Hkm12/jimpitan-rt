<?php

namespace Tests\Feature\Absensi;

use App\Modules\Absensi\Models\AbsensiPetugas;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class AbsensiTest extends TestCase
{
    use MembuatDataOperasional;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
    }

    public function test_absen_online_memakai_waktu_server_bukan_waktu_hp(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);

        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/masuk', [
            'jadwal_id' => $jadwal->id,
            'waktu_perangkat' => '2026-11-18T18:00:00+07:00', // jam HP dimundurkan
        ])->assertCreated()
            ->assertJsonPath('data.waktu_masuk', '2026-11-18T20:00:00+07:00')
            ->assertJsonPath('data.waktu_masuk_perangkat', '2026-11-18T18:00:00+07:00')
            ->assertJsonPath('data.sumber_masuk', 'online')
            ->assertJsonPath('data.status', 'masuk');

        $this->assertError($this->withHeaders($header)->postJson('/api/v1/mobile/absensi/masuk', ['jadwal_id' => $jadwal->id]), 409, 'SUDAH_ABSEN_MASUK');

        $this->travel(3)->hours();
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $jadwal->id])->assertCreated()
            ->assertJsonPath('data.waktu_pulang', '2026-11-18T23:00:00+07:00')
            ->assertJsonPath('data.status', 'selesai');
    }

    public function test_pulang_tanpa_masuk_dan_di_luar_tanggal_ditolak(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $hariIni] = $this->siapkanTugas($petugas);
        ['jadwal' => $lusa] = $this->siapkanTugas($petugas, '2026-11-20');
        $header = $this->loginMobile($petugas);

        $this->assertError($this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $hariIni->id]), 409, 'BELUM_ABSEN_MASUK');
        $this->assertError($this->withHeaders($header)->postJson('/api/v1/mobile/absensi/masuk', ['jadwal_id' => $lusa->id]), 409, 'DI_LUAR_JADWAL');
    }

    public function test_tugas_malam_boleh_absen_pulang_lewat_tengah_malam(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);
        $this->absenMasuk($header, $jadwal);

        $this->travelTo(now()->addHours(5)); // 01:00 WIB tanggal 19
        $this->lupakanAutentikasi();
        $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $jadwal->id])->assertCreated();
    }

    public function test_jadwal_petugas_lain_tidak_bisa_dipakai(): void
    {
        ['jadwal' => $jadwalLain] = $this->siapkanTugas($this->buatPetugas());
        $header = $this->loginMobile($this->buatPetugas());

        $this->assertError($this->withHeaders($header)->postJson('/api/v1/mobile/absensi/masuk', ['jadwal_id' => $jadwalLain->id]), 404, 'JADWAL_TIDAK_VALID');
    }

    public function test_absen_offline_lewat_push_memakai_estimasi_dan_perlu_tinjauan(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);
        $id = (string) Str::uuid();

        // HP lebih lambat 2 menit dari server (offset +120000 ms); absen 30 menit lalu menurut HP.
        $this->push($header, [[
            'jenis' => 'absensi', 'id' => $id,
            'data' => ['jadwal_id' => $jadwal->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-11-18T19:28:00+07:00', 'offset_server_ms' => 120000],
        ]])->assertJsonPath('data.hasil.0.hasil', 'diterima')
            ->assertJsonPath('data.hasil.0.data.status', 'perlu_tinjauan')
            ->assertJsonPath('data.hasil.0.data.waktu_masuk', '2026-11-18T19:30:00+07:00');

        // Kirim ulang → duplikat (idempoten).
        $this->push($header, [[
            'jenis' => 'absensi', 'id' => $id,
            'data' => ['jadwal_id' => $jadwal->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-11-18T19:28:00+07:00', 'offset_server_ms' => 120000],
        ]])->assertJsonPath('data.hasil.0.hasil', 'duplikat');

        $this->assertSame(1, AbsensiPetugas::query()->count());
    }

    public function test_estimasi_offline_tidak_boleh_melebihi_waktu_server(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);

        $this->push($header, [[
            'jenis' => 'absensi', 'id' => (string) Str::uuid(),
            'data' => ['jadwal_id' => $jadwal->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-11-18T23:59:00+07:00'],
        ]])->assertJsonPath('data.hasil.0.data.waktu_masuk', '2026-11-18T20:00:00+07:00');
    }

    public function test_admin_mengonfirmasi_absensi_offline(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal] = $this->siapkanTugas($petugas);
        $this->push($this->loginMobile($petugas), [[
            'jenis' => 'absensi', 'id' => (string) Str::uuid(),
            'data' => ['jadwal_id' => $jadwal->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-11-18T19:00:00+07:00'],
        ]]);
        $absensi = AbsensiPetugas::query()->sole();

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->getJson('/api/v1/admin/absensi?status=perlu_tinjauan')->assertOk()->assertJsonPath('meta.total', 1);

        $this->assertError($this->postJson("/api/v1/admin/absensi/{$absensi->id}/konfirmasi"), 422, 'VALIDASI_GAGAL');
        $this->postJson("/api/v1/admin/absensi/{$absensi->id}/konfirmasi", [
            'catatan' => 'Dikonfirmasi ketua ronda', 'waktu_masuk' => '2026-11-18 19:05',
        ])->assertOk()
            ->assertJsonPath('data.status', 'masuk')
            ->assertJsonPath('data.waktu_masuk', '2026-11-18T19:05:00+07:00')
            ->assertJsonPath('data.ditinjau_oleh', $this->admin->nama);

        $this->assertDatabaseHas('audit_log', ['aksi' => 'absensi.konfirmasi', 'entitas_id' => $absensi->id]);
    }

    public function test_absensi_ditolak_jika_jam_server_belum_sinkron(): void
    {
        config(['jimpitan.cek_ntp' => true]);
        Cache::put('jimpitan:ntp-sinkron', false, 60);
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);

        $this->assertError($this->withHeaders($header)->postJson('/api/v1/mobile/absensi/masuk', ['jadwal_id' => $jadwal->id]), 503, 'JAM_SERVER_BELUM_SINKRON');

        // Lewat push: hasil "tunda" agar HP mengirim ulang nanti.
        $this->push($header, [[
            'jenis' => 'absensi', 'id' => (string) Str::uuid(),
            'data' => ['jadwal_id' => $jadwal->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-11-18T19:00:00+07:00'],
        ]])->assertJsonPath('data.hasil.0.hasil', 'tunda')->assertJsonPath('data.hasil.0.kode', 'JAM_SERVER_BELUM_SINKRON');
    }
}
