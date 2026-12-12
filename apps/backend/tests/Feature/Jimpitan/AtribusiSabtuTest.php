<?php

namespace Tests\Feature\Jimpitan;

use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Support\BulanPenarikan;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Atribusi bulan aturan Sabtu (keputusan Ilham 2026-12-10): penarikan Sabtu awal bulan
 * masuk bulan Sabtu itu, BUKAN bulan Senin minggu periodenya.
 * Kasus batas wajib: periode Senin 30 Nov 2026 – Sabtu 5 Des 2026 → Desember.
 */
class AtribusiSabtuTest extends TestCase
{
    use MembuatDataOperasional;

    private Zona $zona;

    private Rumah $rumah;

    private Petugas $petugas;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-12-05 19:30:00');
        $this->zona = Zona::factory()->create(['nama' => 'Gang Wetan', 'urutan' => 1]);
        $this->rumah = $this->buatRumahDenganQr(['kode_rumah' => 'W-01', 'zona_id' => $this->zona->id])['rumah'];
        $this->petugas = $this->buatPetugas(['nama' => 'Hakim']);
        $this->petugas->forceFill(['zona_id' => $this->zona->id])->save();
    }

    private function catatSabtu(string $tanggal, int $nominal, bool $terverifikasi = true): void
    {
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($this->petugas, $tanggal, $this->zona->id);
        $qr = QrRumah::query()->where('rumah_id', $this->rumah->id)->first();
        PencatatanJimpitan::create([
            'id' => (string) Str::uuid(),
            'periode_id' => $jadwal->periode_id,
            'rumah_id' => $this->rumah->id,
            'tugas_id' => $tugas->id,
            'petugas_id' => $this->petugas->id,
            'nominal_tagihan' => 2000,
            'nominal_diterima' => $nominal,
            'status' => 'terkumpul',
            'metode_input' => 'scan_qr',
            'qr_rumah_id' => $qr?->id,
            'catatan' => $nominal !== 2000 ? 'Bayar lebih untuk lunas' : null,
            'dicatat_at_perangkat' => CarbonImmutable::parse($tanggal.' 19:00:00', 'Asia/Jakarta'),
        ]);
        if ($terverifikasi) {
            $tugas->forceFill(['status' => StatusTugas::Diverifikasi->value])->save();
        }
    }

    public function test_helper_bulan_penarikan(): void
    {
        $this->assertSame('2026-12', BulanPenarikan::kunciDariTanggalMulai('2026-11-30')); // Senin 30 Nov → Sabtu 5 Des
        $this->assertSame('2026-11', BulanPenarikan::kunciDariTanggalMulai('2026-11-23')); // Sabtu 28 Nov
        $this->assertSame(['mulai' => '2026-11-26', 'akhir' => '2026-12-27'], BulanPenarikan::rentangTanggalMulai(2026, 12));
    }

    public function test_penarikan_sabtu_5_desember_masuk_desember_bukan_november(): void
    {
        $this->catatSabtu('2026-12-05', 8000);

        $desember = PosisiBulanan::hitung($this->rumah, 2026, 12);
        $this->assertSame(8000, $desember['terbayar_bulan_ini']);
        $this->assertTrue($desember['mencapai_target']);

        $november = PosisiBulanan::hitung($this->rumah, 2026, 11);
        $this->assertSame(0, $november['terbayar_bulan_ini']);
        $this->assertFalse($november['mencapai_target']);
    }

    public function test_rantai_saldo_mengikuti_bulan_sabtu(): void
    {
        // Sabtu 28 Nov (periode Senin 23 Nov) bayar 8.000 → lunas November, tanpa sisa.
        $this->catatSabtu('2026-11-28', 8000);
        // Sabtu 5 Des bayar 8.000 → lunas Desember dari pembayaran Desember itu sendiri.
        $this->catatSabtu('2026-12-05', 8000);

        $november = PosisiBulanan::hitung($this->rumah, 2026, 11);
        $this->assertSame(8000, $november['terbayar_bulan_ini']);
        $this->assertSame(0, $november['saldo_akhir']);

        $desember = PosisiBulanan::hitung($this->rumah, 2026, 12);
        $this->assertSame(0, $desember['saldo_awal']);
        $this->assertSame(8000, $desember['terbayar_bulan_ini']);
    }

    public function test_rekap_bulanan_desember_memuati_periode_w49_sebagai_minggu_pertama(): void
    {
        $this->catatSabtu('2026-11-28', 8000); // lunas November pada bulannya sendiri
        $this->catatSabtu('2026-12-05', 8000);
        $header = $this->loginMobile($this->petugas, 'hp-hakim');

        $r = $this->withHeaders($header)->getJson('/api/v1/mobile/rekap-bulanan?tahun=2026&bulan=12')->assertOk();
        $this->assertSame('2026-12-05', $r->json('data.minggu.0.tanggal_sabtu'));
        $blok = collect($r->json('data.zona'))->firstWhere('zona.nama', 'Gang Wetan');
        $baris = collect($blok['rumah'])->firstWhere('rumah.kode_rumah', 'W-01');
        $this->assertSame(8000, $baris['terbayar_bulan_ini']);
        $this->assertTrue($baris['lunas']);
        $this->assertSame(8000, $baris['sel'][0]['nominal']);

        // November tidak lagi memuat periode W49 sama sekali.
        $this->lupakanAutentikasi();
        $rNov = $this->withHeaders($header)->getJson('/api/v1/mobile/rekap-bulanan?tahun=2026&bulan=11')->assertOk();
        $sabtuNov = array_column($rNov->json('data.minggu'), 'tanggal_sabtu');
        $this->assertNotContains('2026-12-05', $sabtuNov);
        $this->assertContains('2026-11-28', $sabtuNov);
    }

    public function test_riwayat_zona_saya_mengikuti_bulan_sabtu(): void
    {
        $this->catatSabtu('2026-12-05', 8000);
        $header = $this->loginMobile($this->petugas, 'hp-hakim');

        $r = $this->withHeaders($header)->getJson("/api/v1/mobile/zona-saya/rumah/{$this->rumah->id}?tahun=2026&bulan=12")->assertOk();
        $this->assertCount(1, $r->json('data.riwayat'));
        $this->assertSame(8000, $r->json('data.terbayar_bulan_ini'));

        $this->lupakanAutentikasi();
        $rNov = $this->withHeaders($header)->getJson("/api/v1/mobile/zona-saya/rumah/{$this->rumah->id}?tahun=2026&bulan=11")->assertOk();
        $this->assertCount(0, $rNov->json('data.riwayat'));
    }
}
