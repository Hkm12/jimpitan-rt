<?php

namespace Tests\Feature\Jimpitan;

use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Jimpitan\Support\PosisiBulanan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Aturan tunggakan NEXTARA (keputusan Ilham 2026-12-12): target Rp8.000/bln,
 * rutin Rp2.000 per pembayaran masuk bulan berjalan; kelebihan di atas rutin
 * menutup tunggakan tertua dulu, lalu bulan berjalan, sisanya kredit berantai.
 * Pemutihan bendahara tercatat + audit.
 *
 * Tanggal catat (Rabu, atribusi bulan dari Sabtu periode): Okt 2026 = 7, 14;
 * Nov 2026 = 4, 11, 18, 25; Des 2026 = 2 (Sabtu 5 Des), 9, 16, 23; Jan 2027 = 6.
 */
class TunggakanBulananTest extends TestCase
{
    use MembuatDataOperasional;

    private Petugas $petugas;

    private Zona $zona;

    /** @var array<string, TugasPetugas> tugas per tanggal (satu petugas, satu zona) */
    private array $tugasPerTanggal = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-12-09 20:00:00');
        $this->zona = Zona::factory()->create(['nama' => 'Gang Wetan', 'urutan' => 1]);
        $this->petugas = $this->buatPetugas(['nama' => 'Hakim']);
        $this->petugas->forceFill(['zona_id' => $this->zona->id])->save();
    }

    private function rumahBaru(): array
    {
        return $this->buatRumahDenganQr(['zona_id' => $this->zona->id]);
    }

    private function catat(string $tanggal, Rumah $rumah, QrRumah $qr, int $diterima, bool $terverifikasi = true): void
    {
        $tugas = $this->tugasPerTanggal[$tanggal] ??= $this->siapkanTugas($this->petugas, $tanggal, $this->zona->id)['tugas'];
        $tugas->load('jadwal');

        PencatatanJimpitan::create([
            'id' => (string) Str::uuid(),
            'periode_id' => $tugas->jadwal->periode_id,
            'rumah_id' => $rumah->id,
            'tugas_id' => $tugas->id,
            'petugas_id' => $this->petugas->id,
            'nominal_tagihan' => 2000,
            'nominal_diterima' => $diterima,
            'status' => $diterima >= 2000 ? 'terkumpul' : ($diterima > 0 ? 'sebagian' : 'belum_bayar'),
            'metode_input' => 'scan_qr',
            'qr_rumah_id' => $qr->id,
            'catatan' => $diterima !== 2000 ? 'Dibayar lebih/kurang' : null,
            'dicatat_at_perangkat' => CarbonImmutable::parse($tanggal.' 19:00:00', 'Asia/Jakarta'),
        ]);

        if ($terverifikasi && $tugas->status !== StatusTugas::Diverifikasi) {
            $tugas->forceFill(['status' => StatusTugas::Diverifikasi->value])->save();
        }
    }

    /** Rumah dengan kekurangan November Rp2.000 (bayar 3 × Rp2.000). */
    private function rumahKurangNovember2rb(): array
    {
        ['rumah' => $rumah, 'qr' => $qr] = $this->rumahBaru();
        foreach (['2026-11-04', '2026-11-11', '2026-11-18'] as $tanggal) {
            $this->catat($tanggal, $rumah, $qr, 2000);
        }

        return [$rumah, $qr];
    }

    public function test_contoh_ilham_kekurangan_november_2rb(): void
    {
        // [bayar Desember, total Desember, tunggakan, saldo_akhir, mencapai_target]
        $contoh = [
            [2000, 2000, [['tahun' => 2026, 'bulan' => 11, 'nominal' => 2000]], 0, false],
            [4000, 2000, [], 0, false],
            [6000, 4000, [], 0, false],
            [8000, 6000, [], 0, false],
            [10000, 8000, [], 0, true],
            [12000, 8000, [], 2000, true],
        ];

        foreach ($contoh as [$bayarDes, $totalDes, $tunggakan, $saldoAkhir, $lunas]) {
            [$rumah, $qr] = $this->rumahKurangNovember2rb();
            $this->catat('2026-12-09', $rumah, $qr, $bayarDes);

            $des = PosisiBulanan::hitung($rumah, 2026, 12);
            $this->assertSame($bayarDes, $des['terbayar_bulan_ini'], "bayar {$bayarDes}");
            $this->assertSame($totalDes, $des['total'], "bayar {$bayarDes}");
            $this->assertSame($tunggakan, $des['tunggakan'], "bayar {$bayarDes}");
            $this->assertSame($saldoAkhir, $des['saldo_akhir'], "bayar {$bayarDes}");
            $this->assertSame($lunas, $des['mencapai_target'], "bayar {$bayarDes}");

            if ($bayarDes === 2000) {
                $this->assertSame(['Masih ada tunggakan November: Rp2.000.'], $des['keterangan']);
            } else {
                $this->assertContains(
                    'Tunggakan November sudah dilunasi dari pembayaran Desember.',
                    $des['keterangan'],
                    "bayar {$bayarDes}",
                );
            }
            if ($bayarDes === 12000) {
                $this->assertContains('Kelebihan Desember masuk kredit Januari.', $des['keterangan']);
                $jan = PosisiBulanan::hitung($rumah, 2027, 1);
                $this->assertSame(2000, $jan['saldo_awal']);
                $this->assertSame(2000, $jan['total']);
                $this->assertSame([], $jan['tunggakan']);
            }
        }
    }

    public function test_kurang_dua_bulan_kelebihan_menutup_tertua_dulu(): void
    {
        ['rumah' => $rumah, 'qr' => $qr] = $this->rumahBaru();
        // Oktober bayar 4.000 (kurang 4.000), November bayar 6.000 rutin (kurang 2.000).
        $this->catat('2026-10-07', $rumah, $qr, 2000);
        $this->catat('2026-10-14', $rumah, $qr, 2000);
        foreach (['2026-11-04', '2026-11-11', '2026-11-18'] as $tanggal) {
            $this->catat($tanggal, $rumah, $qr, 2000);
        }
        // Desember bayar 8.000: rutin 2.000 Desember, kelebihan 6.000 tutup Okt+Nov.
        $this->catat('2026-12-09', $rumah, $qr, 8000);

        $des = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame(2000, $des['total']);
        $this->assertSame([], $des['tunggakan']);
        $this->assertContains('Tunggakan Oktober sudah dilunasi dari pembayaran Desember.', $des['keterangan']);
        $this->assertContains('Tunggakan November sudah dilunasi dari pembayaran Desember.', $des['keterangan']);
    }

    public function test_bayar_sebagian_tunggakan(): void
    {
        ['rumah' => $rumah, 'qr' => $qr] = $this->rumahBaru();
        $this->catat('2026-11-04', $rumah, $qr, 2000); // November kurang 6.000
        $this->catat('2026-12-09', $rumah, $qr, 4000); // rutin Des 2.000 + Nov 2.000

        $des = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame(2000, $des['total']);
        $this->assertSame([['tahun' => 2026, 'bulan' => 11, 'nominal' => 4000]], $des['tunggakan']);
        $this->assertSame(['Masih ada tunggakan November: Rp4.000.'], $des['keterangan']);
    }

    public function test_bayar_rutin_terus_tunggakan_membeku(): void
    {
        [$rumah, $qr] = $this->rumahKurangNovember2rb();
        foreach (['2026-12-02', '2026-12-09', '2026-12-16', '2026-12-23'] as $tanggal) {
            $this->catat($tanggal, $rumah, $qr, 2000);
        }

        $des = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame(8000, $des['total']);
        $this->assertTrue($des['mencapai_target']);
        $this->assertSame([['tahun' => 2026, 'bulan' => 11, 'nominal' => 2000]], $des['tunggakan']);

        $this->catat('2027-01-06', $rumah, $qr, 2000);
        $jan = PosisiBulanan::hitung($rumah, 2027, 1);
        $this->assertSame(2000, $jan['total']);
        $this->assertSame([['tahun' => 2026, 'bulan' => 11, 'nominal' => 2000]], $jan['tunggakan']);
        $this->assertSame(['Masih ada tunggakan November 2026: Rp2.000.'], $jan['keterangan']);
    }

    public function test_kelebihan_besar_kredit_berantai_multi_bulan(): void
    {
        ['rumah' => $rumah, 'qr' => $qr] = $this->rumahBaru();
        $this->catat('2026-11-04', $rumah, $qr, 24000); // Nov lunas + kredit 16.000

        $nov = PosisiBulanan::hitung($rumah, 2026, 11);
        $this->assertSame(8000, $nov['total']);
        $this->assertSame(16000, $nov['saldo_akhir']);
        $this->assertContains('Kelebihan November masuk kredit Desember.', $nov['keterangan']);

        $des = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame(16000, $des['saldo_awal']);
        $this->assertSame(0, $des['terbayar_bulan_ini']);
        $this->assertSame(8000, $des['total']);
        $this->assertTrue($des['mencapai_target']);
        $this->assertSame(8000, $des['saldo_akhir']);
        $this->assertSame([], $des['keterangan']); // kredit bukan berasal dari Desember

        $jan = PosisiBulanan::hitung($rumah, 2027, 1);
        $this->assertSame(8000, $jan['saldo_awal']);
        $this->assertSame(8000, $jan['total']);
        $this->assertSame(0, $jan['saldo_akhir']);

        $feb = PosisiBulanan::hitung($rumah, 2027, 2);
        $this->assertSame(0, $feb['total']);
        $this->assertFalse($feb['mencapai_target']);
        $this->assertSame([], $feb['tunggakan']);
    }

    public function test_bulan_tanpa_pembayaran_di_tengah_rantai_jadi_tunggakan_penuh(): void
    {
        ['rumah' => $rumah, 'qr' => $qr] = $this->rumahBaru();
        $this->catat('2026-11-04', $rumah, $qr, 8000); // November lunas
        // Desember tanpa pembayaran sama sekali.
        $this->catat('2027-01-06', $rumah, $qr, 2000);

        $jan = PosisiBulanan::hitung($rumah, 2027, 1);
        $this->assertSame(2000, $jan['total']);
        $this->assertSame([['tahun' => 2026, 'bulan' => 12, 'nominal' => 8000]], $jan['tunggakan']);
        $this->assertSame(['Masih ada tunggakan Desember 2026: Rp8.000.'], $jan['keterangan']);
    }

    public function test_setelah_lunas_bayar_lagi_menjadi_kredit(): void
    {
        [$rumah, $qr] = $this->rumahKurangNovember2rb();
        $this->catat('2026-12-09', $rumah, $qr, 10000); // Nov + Des lunas
        $this->catat('2026-12-16', $rumah, $qr, 2000);  // bayar lagi setelah lunas

        $des = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame(12000, $des['terbayar_bulan_ini']);
        $this->assertSame(8000, $des['total']);
        $this->assertSame([], $des['tunggakan']);
        $this->assertSame(2000, $des['saldo_akhir']);
        $this->assertContains('Kelebihan Desember masuk kredit Januari.', $des['keterangan']);
    }

    public function test_hanya_terverifikasi_tidak_menghitung_belum_verifikasi(): void
    {
        [$rumah, $qr] = $this->rumahKurangNovember2rb(); // November terverifikasi
        // Tugas Desember terpisah dan TIDAK diverifikasi.
        $this->catat('2026-12-09', $rumah, $qr, 4000, terverifikasi: false);

        $resmi = PosisiBulanan::hitung($rumah, 2026, 12, hanyaTerverifikasi: true);
        $this->assertSame(0, $resmi['terbayar_bulan_ini']);
        $this->assertSame(0, $resmi['total']);
        $this->assertSame([['tahun' => 2026, 'bulan' => 11, 'nominal' => 2000]], $resmi['tunggakan']);

        $semua = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame(2000, $semua['total']);
        $this->assertSame([], $semua['tunggakan']);
    }

    public function test_atribusi_sabtu_tetap_berlaku(): void
    {
        [$rumah, $qr] = $this->rumahKurangNovember2rb();
        // Sabtu 5 Desember (periode Senin 30 Nov) bayar 4.000 → masuk Desember.
        $this->catat('2026-12-05', $rumah, $qr, 4000);

        $des = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame(4000, $des['terbayar_bulan_ini']);
        $this->assertSame(2000, $des['total']);
        $this->assertSame([], $des['tunggakan']);

        $nov = PosisiBulanan::hitung($rumah, 2026, 11);
        $this->assertSame(6000, $nov['terbayar_bulan_ini']);
        $this->assertSame(6000, $nov['total']);
    }

    public function test_pemutihan_default_seluruh_kekurangan_tercatat_dan_audit(): void
    {
        [$rumah, $qr] = $this->rumahKurangNovember2rb();

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $respons = $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/pemutihan", [
            'tahun' => 2026, 'bulan' => 11, 'alasan' => 'Rumah kosong, warga pindah',
        ])->assertOk();

        $respons->assertJsonPath('data.pemutihan.nominal', 2000)
            ->assertJsonPath('data.pemutihan.alasan', 'Rumah kosong, warga pindah')
            ->assertJsonPath('data.pemutihan.admin.nama', $this->admin->nama)
            ->assertJsonPath('data.total', 8000)
            ->assertJsonPath('data.terbayar_bulan_ini', 6000) // pemutihan bukan uang tunai
            ->assertJsonPath('data.status', 'mencapai_target')
            ->assertJsonPath('data.tunggakan', [])
            ->assertJsonPath('data.keterangan', ['Diputihkan bendahara.']);

        $this->assertDatabaseHas('pemutihan_tunggakan', [
            'rumah_id' => $rumah->id, 'tahun' => 2026, 'bulan' => 11,
            'nominal' => 2000, 'admin_id' => $this->admin->id,
        ]);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'lunas_bulanan.pemutihan']);

        // Desember rutin tidak lagi dibebani tunggakan November.
        $this->catat('2026-12-09', $rumah, $qr, 2000);
        $des = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame(2000, $des['total']);
        $this->assertSame([], $des['tunggakan']);
    }

    public function test_pemutihan_sebagian_dan_validasi(): void
    {
        ['rumah' => $rumah] = $this->rumahBaru();
        $qr = QrRumah::query()->where('rumah_id', $rumah->id)->first();
        $this->catat('2026-11-04', $rumah, $qr, 2000); // November kurang 6.000

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);

        // Melebihi kekurangan ditolak.
        $this->assertError(
            $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/pemutihan", [
                'tahun' => 2026, 'bulan' => 11, 'nominal' => 7000, 'alasan' => 'Uji',
            ]),
            422,
            'NOMINAL_MELEBIHI_KEKURANGAN',
        );
        // Alasan wajib.
        $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/pemutihan", [
            'tahun' => 2026, 'bulan' => 11, 'nominal' => 2000,
        ])->assertUnprocessable();

        // Pemutihan sebagian 2.000: November masih kurang 4.000.
        $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/pemutihan", [
            'tahun' => 2026, 'bulan' => 11, 'nominal' => 2000, 'alasan' => 'Warga kesulitan',
        ])->assertOk()->assertJsonPath('data.total', 4000);

        $des = PosisiBulanan::hitung($rumah, 2026, 12);
        $this->assertSame([['tahun' => 2026, 'bulan' => 11, 'nominal' => 4000]], $des['tunggakan']);
        $this->assertSame(
            ['Masih ada tunggakan November: Rp4.000.', 'Diputihkan bendahara.'],
            $des['keterangan'],
        );

        // Sisa kekurangan diputihkan bertahap sampai lunas; berikutnya ditolak.
        $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/pemutihan", [
            'tahun' => 2026, 'bulan' => 11, 'alasan' => 'Sisa diputihkan',
        ])->assertOk()->assertJsonPath('data.pemutihan.nominal', 4000)
            ->assertJsonPath('data.total', 8000);

        $this->assertError(
            $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/pemutihan", [
                'tahun' => 2026, 'bulan' => 11, 'alasan' => 'Lagi',
            ]),
            422,
            'TIDAK_ADA_KEKURANGAN',
        );
    }

    public function test_pemutihan_ditolak_bila_sudah_tertutup_pembayaran_berikutnya(): void
    {
        [$rumah, $qr] = $this->rumahKurangNovember2rb();
        $this->catat('2026-12-09', $rumah, $qr, 4000); // kelebihan menutup November

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $this->assertError(
            $this->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/pemutihan", [
                'tahun' => 2026, 'bulan' => 11, 'alasan' => 'Terlambat',
            ]),
            422,
            'TIDAK_ADA_KEKURANGAN',
        );
        $this->assertDatabaseMissing('pemutihan_tunggakan', ['rumah_id' => $rumah->id]);
    }

    public function test_pemutihan_hanya_untuk_admin(): void
    {
        [$rumah] = $this->rumahKurangNovember2rb();
        $header = $this->loginMobile($this->petugas);

        $this->withHeaders($header)->postJson("/api/v1/admin/lunas-bulanan/{$rumah->id}/pemutihan", [
            'tahun' => 2026, 'bulan' => 11, 'alasan' => 'Uji',
        ])->assertForbidden();
    }

    public function test_tunggakan_dan_keterangan_di_respons_admin_zona_saya_dan_rekap(): void
    {
        [$rumah, $qr] = $this->rumahKurangNovember2rb();
        $this->catat('2026-12-09', $rumah, $qr, 2000); // rutin saja, tunggakan membeku

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin);
        $admin = $this->getJson('/api/v1/admin/lunas-bulanan?tahun=2026&bulan=12')->assertOk();
        $baris = collect($admin->json('data.rumah'))->firstWhere('rumah.id', $rumah->id);
        $this->assertSame([['tahun' => 2026, 'bulan' => 11, 'nominal' => 2000]], $baris['tunggakan']);
        $this->assertSame(['Masih ada tunggakan November: Rp2.000.'], $baris['keterangan']);

        $header = $this->loginMobile($this->petugas);

        $zona = $this->withHeaders($header)->getJson('/api/v1/mobile/zona-saya?tahun=2026&bulan=12')->assertOk();
        $barisZona = collect($zona->json('data.rumah'))->firstWhere('rumah.id', $rumah->id);
        $this->assertSame([['tahun' => 2026, 'bulan' => 11, 'nominal' => 2000]], $barisZona['tunggakan']);
        $this->assertSame(['Masih ada tunggakan November: Rp2.000.'], $barisZona['keterangan']);

        $this->lupakanAutentikasi();
        $rincian = $this->withHeaders($header)
            ->getJson("/api/v1/mobile/zona-saya/rumah/{$rumah->id}?tahun=2026&bulan=12")->assertOk();
        $this->assertSame($barisZona['tunggakan'], $rincian->json('data.tunggakan'));
        $this->assertSame($barisZona['keterangan'], $rincian->json('data.keterangan'));

        $this->lupakanAutentikasi();
        $rekap = $this->withHeaders($header)->getJson('/api/v1/mobile/rekap-bulanan?tahun=2026&bulan=12')->assertOk();
        $blok = collect($rekap->json('data.zona'))->firstWhere('zona.nama', 'Gang Wetan');
        $barisRekap = collect($blok['rumah'])->firstWhere('rumah.id', $rumah->id);
        $this->assertSame($barisZona['tunggakan'], $barisRekap['tunggakan']);
        $this->assertSame($barisZona['keterangan'], $barisRekap['keterangan']);

        $this->lupakanAutentikasi();
        $rincianRekap = $this->withHeaders($header)
            ->getJson("/api/v1/mobile/rekap-bulanan/rumah/{$rumah->id}?tahun=2026&bulan=12")->assertOk();
        $this->assertSame($barisZona['tunggakan'], $rincianRekap->json('data.tunggakan'));
        $this->assertSame($barisZona['keterangan'], $rincianRekap->json('data.keterangan'));
    }
}
