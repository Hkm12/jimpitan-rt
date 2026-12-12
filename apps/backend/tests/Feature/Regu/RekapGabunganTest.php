<?php

namespace Tests\Feature\Regu;

use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Rekap gabungan (desain 2026-12-08): ringkasan regu menyertakan per anggota jam masuk–
 * pulang DAN status kehadiran tampil (field aditif `dihitung_hadir` + `konfirmasi_manual`)
 * agar layar rekap gabungan bisa menampilkan blok per petugas. Field lama tidak berubah.
 */
class RekapGabunganTest extends TestCase
{
    use MembuatDataOperasional;

    private const SABTU = '2026-11-21';

    /** @var array<string, array{petugas: Petugas, tugas: mixed, header: array<string, string>, jadwal: mixed}> */
    private array $p = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-11-21 19:30:00');
        $blokA = Zona::factory()->create(['nama' => 'Blok A', 'urutan' => 1]);
        $this->buatRumahDenganQr(['kode_rumah' => 'A-01', 'zona_id' => $blokA->id]);

        foreach (['budi', 'siti'] as $nama) {
            $petugas = $this->buatPetugas(['nama' => ucfirst($nama)]);
            ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas, self::SABTU, $blokA->id);
            $header = $this->loginMobile($petugas, "hp-{$nama}");
            $this->p[$nama] = ['petugas' => $petugas, 'tugas' => $tugas, 'header' => $header, 'jadwal' => $jadwal];
        }
    }

    private function regu(string $nama): TestResponse
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($this->p[$nama]['header'])
            ->getJson("/api/v1/mobile/tugas/{$this->p[$nama]['tugas']->id}/regu")->assertOk();
    }

    /** @return array<string, mixed> */
    private function anggota(TestResponse $respons, string $nama): array
    {
        $baris = collect($respons->json('data.anggota'))->firstWhere('petugas.nama', $nama);
        $this->assertNotNull($baris, "Anggota {$nama} tidak ada di ringkasan regu.");

        return $baris;
    }

    public function test_ringkasan_regu_memuat_jam_absen_dan_status_kehadiran(): void
    {
        // Budi absen masuk + menarik 1 rumah; Siti belum absen sama sekali.
        $this->absenMasuk($this->p['budi']['header'], $this->p['budi']['jadwal']);
        $rumahQr = $this->buatRumahDenganQr(['kode_rumah' => 'A-02']);
        $this->push($this->p['budi']['header'], [
            $this->itemPencatatan($this->p['budi']['tugas'], $rumahQr['rumah'], $rumahQr['qr']),
        ]);

        $respons = $this->regu('budi');

        $budi = $this->anggota($respons, 'Budi');
        $this->assertNotNull($budi['absensi']);
        $this->assertNotNull($budi['absensi']['waktu_masuk']);
        $this->assertNull($budi['absensi']['waktu_pulang']);
        // Masih masa tenggang (hari tugas) → dihitung hadir sementara.
        $this->assertTrue($budi['absensi']['dihitung_hadir']);
        $this->assertFalse($budi['absensi']['konfirmasi_manual']);
        $this->assertSame(1, $budi['jumlah_rumah']);

        $siti = $this->anggota($respons, 'Siti');
        $this->assertNull($siti['absensi']);
    }

    public function test_kehadiran_ketat_setelah_masa_tenggang_dan_konfirmasi_manual(): void
    {
        // Siti absen masuk tetapi tidak menarik satu rumah pun.
        $this->absenMasuk($this->p['siti']['header'], $this->p['siti']['jadwal']);
        $this->absenMasuk($this->p['budi']['header'], $this->p['budi']['jadwal']);
        $rumahQr = $this->buatRumahDenganQr(['kode_rumah' => 'A-03']);
        $this->push($this->p['budi']['header'], [
            $this->itemPencatatan($this->p['budi']['tugas'], $rumahQr['rumah'], $rumahQr['qr']),
        ]);

        // Lewati masa tenggang (hari tugas + 2): penilaian menjadi ketat.
        $this->travelTo(now()->addDays(2));

        $respons = $this->regu('budi');
        $this->assertTrue($this->anggota($respons, 'Budi')['absensi']['dihitung_hadir']);
        $siti = $this->anggota($respons, 'Siti');
        $this->assertFalse($siti['absensi']['dihitung_hadir']);
        $this->assertFalse($siti['absensi']['konfirmasi_manual']);

        // Bendahara/Admin mengonfirmasi manual (kasus abu-abu) → Siti dihitung hadir.
        $absensi = AbsensiPetugas::query()->where('jadwal_id', $this->p['siti']['jadwal']->id)->sole();
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin ??= $this->buatAdmin());
        $this->postJson("/api/v1/admin/absensi/{$absensi->id}/konfirmasi-kehadiran", [
            'catatan' => 'Hadir saat kumpul setor; malam itu tidak kebagian rumah.',
        ])->assertOk();

        $respons = $this->regu('budi');
        $siti = $this->anggota($respons, 'Siti');
        $this->assertTrue($siti['absensi']['dihitung_hadir']);
        $this->assertTrue($siti['absensi']['konfirmasi_manual']);
    }
}
