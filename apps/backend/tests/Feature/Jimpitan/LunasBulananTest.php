<?php

namespace Tests\Feature\Jimpitan;

use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Fitur lunas jimpitan bulanan: target flat per bulan (pengaturan jimpitan.target_bulanan),
 * kelebihan menjadi saldo kredit bulan berikutnya, pengesahan oleh admin.
 *
 * Senin-senin yang dipakai: Nov 2026 = 2, 9, 16, 23, 30; Des 2026 = 7, 14, 21, 28.
 * Bulan pencatatan mengikuti bulan tanggal_mulai periode mingguannya.
 */
class LunasBulananTest extends TestCase
{
    use MembuatDataOperasional;

    /** Catat pembayaran langsung di basis data pada minggu yang memuat $tanggal. */
    private function catat(Petugas $petugas, string $tanggal, Rumah $rumah, QrRumah $qr, int $diterima, int $tagihan = 2000): void
    {
        ['tugas' => $tugas] = $this->siapkanTugas($petugas, $tanggal, $rumah->zona_id);
        $tugas->load('jadwal');

        PencatatanJimpitan::create([
            'id' => (string) Str::uuid(),
            'periode_id' => $tugas->jadwal->periode_id,
            'rumah_id' => $rumah->id,
            'tugas_id' => $tugas->id,
            'petugas_id' => $petugas->id,
            'nominal_tagihan' => $tagihan,
            'nominal_diterima' => $diterima,
            'status' => $diterima >= $tagihan && $diterima > 0 ? 'terkumpul' : ($diterima > 0 ? 'sebagian' : 'belum_bayar'),
            'metode_input' => 'scan_qr',
            'qr_rumah_id' => $qr->id,
            // A-23: catatan wajib bila nominal diterima berbeda dari tagihan mingguan.
            'catatan' => $diterima !== $tagihan ? 'Dibayar lebih untuk lunas bulanan' : null,
            'dicatat_at_perangkat' => CarbonImmutable::parse($tanggal.' 19:00:00', 'Asia/Jakarta'),
        ]);
    }

    /** Ambil baris rekap satu rumah dari respons GET lunas-bulanan. */
    private function barisRumah(TestResponse $respons, Rumah $rumah): array
    {
        $respons->assertOk();
        $baris = collect($respons->json('data.rumah'))->firstWhere('rumah.id', $rumah->id);
        $this->assertNotNull($baris, 'Rumah tidak ada di rekap bulanan.');

        return $baris;
    }

    private function rekap(int $tahun, int $bulan): TestResponse
    {
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        return $this->getJson("/api/v1/admin/lunas-bulanan?tahun={$tahun}&bulan={$bulan}");
    }

    public function test_bayar_sekali_lunas_di_minggu_pertama_lalu_diverifikasi_admin(): void
    {
        $this->bekukanWaktu();
        $petugas = $this->buatPetugas();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $this->catat($petugas, '2026-11-04', $rumah, $qr, 8000);

        $baris = $this->barisRumah($this->rekap(2026, 11), $rumah);
        $this->assertSame(8000, $baris['target']);
        $this->assertSame(0, $baris['saldo_awal']);
        $this->assertSame(8000, $baris['terbayar_bulan_ini']);
        $this->assertSame(8000, $baris['total']);
        $this->assertSame('mencapai_target', $baris['status']);
        $this->assertSame(0, $baris['saldo_bulan_depan']);
        $this->assertNull($baris['verifikasi']);

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $hasil = $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/verifikasi", [
            'tahun' => 2026, 'bulan' => 11,
        ])->assertOk();
        $hasil->assertJsonPath('data.status', 'lunas_terverifikasi')
            ->assertJsonPath('data.verifikasi.admin.nama', $this->admin->nama);

        $respons = $this->rekap(2026, 11);
        $baris = $this->barisRumah($respons, $rumah);
        $this->assertSame('lunas_terverifikasi', $baris['status']);
        $this->assertSame(1, $respons->json('data.ringkasan.lunas_terverifikasi'));
        $this->assertDatabaseHas('verifikasi_lunas_bulanan', [
            'rumah_id' => $rumah->id, 'tahun' => 2026, 'bulan' => 11, 'admin_id' => $this->admin->id,
        ]);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'lunas_bulanan.verifikasi']);
    }

    public function test_bayar_setelah_lunas_menjadi_kredit_bulan_depan(): void
    {
        $this->bekukanWaktu();
        $petugas = $this->buatPetugas();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        // Minggu pertama lunas 8.000; minggu ketiga rumah membayar lagi 2.000 (bulan yang sama).
        $this->catat($petugas, '2026-11-04', $rumah, $qr, 8000);
        $this->catat($petugas, '2026-11-18', $rumah, $qr, 2000);

        $baris = $this->barisRumah($this->rekap(2026, 11), $rumah);
        $this->assertSame(10000, $baris['terbayar_bulan_ini']);
        $this->assertSame('mencapai_target', $baris['status']);
        $this->assertSame(2000, $baris['saldo_bulan_depan']);

        // Bulan berikutnya mulai dengan saldo kredit 2.000 tsb.
        $baris = $this->barisRumah($this->rekap(2026, 12), $rumah);
        $this->assertSame(2000, $baris['saldo_awal']);
        $this->assertSame(0, $baris['terbayar_bulan_ini']);
        $this->assertSame(2000, $baris['total']);
        $this->assertSame('belum_lunas', $baris['status']);
        $this->assertSame(0, $baris['saldo_bulan_depan']);
    }

    public function test_bayar_sebagian_lintas_minggu_mencapai_target(): void
    {
        $this->bekukanWaktu();
        $petugas = $this->buatPetugas();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $this->catat($petugas, '2026-11-04', $rumah, $qr, 2000);
        $this->catat($petugas, '2026-11-11', $rumah, $qr, 2000);
        $this->catat($petugas, '2026-11-18', $rumah, $qr, 2000);

        $baris = $this->barisRumah($this->rekap(2026, 11), $rumah);
        $this->assertSame(6000, $baris['terbayar_bulan_ini']);
        $this->assertSame('belum_lunas', $baris['status']);

        $this->catat($petugas, '2026-11-25', $rumah, $qr, 2000);

        $baris = $this->barisRumah($this->rekap(2026, 11), $rumah);
        $this->assertSame(8000, $baris['terbayar_bulan_ini']);
        $this->assertSame('mencapai_target', $baris['status']);
        $this->assertSame(0, $baris['saldo_bulan_depan']);
    }

    public function test_bulan_tanpa_pembayaran_mengonsumsi_saldo_dari_bulan_sebelumnya(): void
    {
        $this->bekukanWaktu();
        $petugas = $this->buatPetugas();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        // Bayar dua bulan sekaligus di November: Desember lunas dari saldo, tanpa pembayaran baru.
        $this->catat($petugas, '2026-11-04', $rumah, $qr, 16000);

        $baris = $this->barisRumah($this->rekap(2026, 11), $rumah);
        $this->assertSame('mencapai_target', $baris['status']);
        $this->assertSame(8000, $baris['saldo_bulan_depan']);

        $baris = $this->barisRumah($this->rekap(2026, 12), $rumah);
        $this->assertSame(8000, $baris['saldo_awal']);
        $this->assertSame(0, $baris['terbayar_bulan_ini']);
        $this->assertSame(8000, $baris['total']);
        $this->assertSame('mencapai_target', $baris['status']);
        $this->assertSame(0, $baris['saldo_bulan_depan']);

        $baris = $this->barisRumah($this->rekap(2027, 1), $rumah);
        $this->assertSame(0, $baris['saldo_awal']);
        $this->assertSame('belum_lunas', $baris['status']);
    }

    public function test_target_diubah_admin_memengaruhi_hitungan(): void
    {
        $this->bekukanWaktu();
        $petugas = $this->buatPetugas();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();
        $this->catat($petugas, '2026-11-04', $rumah, $qr, 8000);

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->getJson('/api/v1/admin/pengaturan')->assertOk()
            ->assertJsonFragment(['kunci' => 'jimpitan.target_bulanan', 'nilai' => 8000]);

        $baris = $this->barisRumah($this->rekap(2026, 11), $rumah);
        $this->assertSame('mencapai_target', $baris['status']);

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->putJson('/api/v1/admin/pengaturan', ['pengaturan' => [
            ['kunci' => 'jimpitan.target_bulanan', 'nilai' => 10000],
        ]])->assertOk();

        $baris = $this->barisRumah($this->rekap(2026, 11), $rumah);
        $this->assertSame(10000, $baris['target']);
        $this->assertSame(8000, $baris['total']);
        $this->assertSame('belum_lunas', $baris['status']);
        $this->assertSame(0, $baris['saldo_bulan_depan']);
    }

    public function test_verifikasi_ditolak_bila_belum_mencapai_target(): void
    {
        $this->bekukanWaktu();
        $petugas = $this->buatPetugas();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();
        $this->catat($petugas, '2026-11-04', $rumah, $qr, 2000);

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->assertError(
            $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/verifikasi", ['tahun' => 2026, 'bulan' => 11]),
            422,
            'BELUM_MENCAPAI_TARGET',
        );
        $this->assertDatabaseMissing('verifikasi_lunas_bulanan', ['rumah_id' => $rumah->id]);
    }

    public function test_pencatatan_setelah_lunas_tetap_diterima_dan_status_bulanan_ada_di_pull(): void
    {
        $this->bekukanWaktu('2026-11-18 20:00:00');
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas);
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $header = $this->loginMobile($petugas);
        $this->absenMasuk($header, $jadwal);
        // Bayar lunas satu bulan sekaligus pada minggu berjalan (kelebihan dari tagihan mingguan wajib bercatatan, A-23).
        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qr, [
            'nominal_diterima' => 8000, 'status' => 'terkumpul', 'catatan' => 'Bayar lunas satu bulan',
        ])])->assertJsonPath('data.hasil.0.hasil', 'diterima');

        // Admin mengesahkan lunas November.
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/verifikasi", ['tahun' => 2026, 'bulan' => 11])
            ->assertOk()->assertJsonPath('data.status', 'lunas_terverifikasi');

        // Desember: rumah yang sudah lunas tetap dapat dicatat; masuk hitungan Desember.
        $this->bekukanWaktu('2026-12-09 20:00:00');
        ['jadwal' => $jadwalDes, 'tugas' => $tugasDes] = $this->siapkanTugas($petugas, '2026-12-09', $rumah->zona_id);
        $header = $this->loginMobile($petugas);
        $this->absenMasuk($header, $jadwalDes);
        $this->push($header, [$this->itemPencatatan($tugasDes, $rumah, $qr, [
            'nominal_diterima' => 2000, 'status' => 'terkumpul',
        ])])->assertJsonPath('data.hasil.0.hasil', 'diterima');

        // Pull memuat status bulanan bulan berjalan + target pada pengaturan.
        $this->lupakanAutentikasi();
        $pull = $this->withHeaders($header)->getJson('/api/v1/mobile/sync/pull')->assertOk();
        $pull->assertJsonPath('data.pengaturan.target_bulanan', 8000);
        $status = collect($pull->json('data.lunas_bulanan'))->firstWhere('rumah_id', $rumah->id);
        $this->assertNotNull($status);
        $this->assertSame('2026-12', $status['bulan']);
        $this->assertSame(8000, $status['target']);
        $this->assertSame(0, $status['saldo_awal']);
        $this->assertSame(2000, $status['terbayar_bulan_ini']);
        $this->assertFalse($status['lunas']);
        $this->assertFalse($status['terverifikasi']);
        $this->assertSame(0, $status['saldo_bulan_depan']);
    }

    public function test_rekap_bulanan_hanya_untuk_admin(): void
    {
        $this->bekukanWaktu();
        $petugas = $this->buatPetugas();
        $header = $this->loginMobile($petugas);

        $this->withHeaders($header)->getJson('/api/v1/admin/lunas-bulanan')->assertForbidden();
    }
}
