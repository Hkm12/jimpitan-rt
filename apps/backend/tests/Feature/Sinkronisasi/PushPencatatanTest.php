<?php

namespace Tests\Feature\Sinkronisasi;

use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\QrRumah\Actions\BuatQrRumahAction;
use App\Modules\Rumah\Actions\SimpanRumahAction;
use App\Modules\Sinkronisasi\Models\SyncBatch;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

class PushPencatatanTest extends TestCase
{
    use MembuatDataOperasional;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu();
    }

    /** Petugas siap mencatat: login, punya tugas, sudah absen masuk. */
    private function siap(): array
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas, 'hp-'.$petugas->kode_petugas);
        $this->absenMasuk($header, $jadwal);

        return [$petugas, $tugas, $header];
    }

    public function test_pencatatan_diterima_dan_kirim_ulang_menjadi_duplikat(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();
        $item = $this->itemPencatatan($tugas, $rumah, $qr);
        $batch = (string) Str::uuid();

        $this->push($header, [$item], $batch)
            ->assertJsonPath('data.hasil.0.hasil', 'diterima')
            ->assertJsonPath('data.hasil.0.data.status_data', 'aktif');
        $this->push($header, [$item], $batch)->assertJsonPath('data.hasil.0.hasil', 'duplikat');

        $this->assertSame(1, PencatatanJimpitan::query()->count());
        $this->assertSame(2, SyncBatch::query()->sole()->jumlah_item + 1); // batch sama dicatat sekali, angka = proses terakhir
    }

    public function test_versi_lebih_baru_memperbarui_pencatatan(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();
        $id = (string) Str::uuid();

        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qr, id: $id)]);
        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qr, [
            'nominal_diterima' => 1000, 'status' => 'sebagian', 'catatan' => 'Uang kecil kurang',
        ], $id, 2)])->assertJsonPath('data.hasil.0.hasil', 'diterima')->assertJsonPath('data.hasil.0.data.versi', 2);

        // Versi lama datang terlambat → diabaikan.
        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qr, id: $id)])->assertJsonPath('data.hasil.0.hasil', 'duplikat');
        $this->assertSame(1000, PencatatanJimpitan::query()->findOrFail($id)->nominal_diterima);
    }

    public function test_rumah_yang_sama_dari_petugas_lain_menjadi_konflik(): void
    {
        [, $tugasA, $headerA] = $this->siap();
        [, $tugasB, $headerB] = $this->siap();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $this->push($headerA, [$this->itemPencatatan($tugasA, $rumah, $qr)])->assertJsonPath('data.hasil.0.hasil', 'diterima');
        $this->push($headerB, [$this->itemPencatatan($tugasB, $rumah, $qr)])
            ->assertJsonPath('data.hasil.0.hasil', 'konflik')
            ->assertJsonPath('data.hasil.0.kode', 'RUMAH_SUDAH_DICATAT')
            ->assertJsonPath('data.hasil.0.data.status_data', 'konflik');

        // Waktu tes dibekukan sehingga created_at kedua baris identik; urutan orderBy('created_at')
        // tidak terdefinisi untuk nilai seri. Yang diverifikasi di sini: tepat satu aktif + satu konflik.
        $statusData = PencatatanJimpitan::query()->get()->map(fn ($p) => $p->status_data->value)->all();
        sort($statusData);
        $this->assertSame(['aktif', 'konflik'], $statusData);
    }

    public function test_aturan_status_nominal_dan_catatan(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $r1, 'qr' => $q1] = $this->buatRumahDenganQr();
        ['rumah' => $r2, 'qr' => $q2] = $this->buatRumahDenganQr();
        ['rumah' => $r3] = $this->buatRumahDenganQr();

        $respons = $this->push($header, [
            $this->itemPencatatan($tugas, $r1, $q1, ['nominal_diterima' => 1000, 'status' => 'terkumpul']),
            $this->itemPencatatan($tugas, $r2, $q2, ['nominal_diterima' => 1000, 'status' => 'sebagian']),
            $this->itemPencatatan($tugas, $r3, null, ['catatan' => null]),
        ]);

        $respons->assertJsonPath('data.hasil.0.hasil', 'ditolak')->assertJsonPath('data.hasil.0.kode', 'VALIDASI_GAGAL')
            ->assertJsonPath('data.hasil.1.hasil', 'ditolak')
            ->assertJsonPath('data.hasil.1.pesan', 'Catatan wajib diisi karena nominal diterima berbeda dari tagihan.')
            ->assertJsonPath('data.hasil.2.pesan', 'Catatan wajib diisi untuk pencatatan tanpa scan QR.');
    }

    public function test_belum_bayar_dan_tidak_ada_penghuni_via_qr_tanpa_catatan(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $r1, 'qr' => $q1] = $this->buatRumahDenganQr();
        ['rumah' => $r2, 'qr' => $q2] = $this->buatRumahDenganQr(['status_hunian' => 'kosong']);

        $this->push($header, [
            $this->itemPencatatan($tugas, $r1, $q1, ['nominal_diterima' => 0, 'status' => 'belum_bayar']),
            $this->itemPencatatan($tugas, $r2, $q2, ['nominal_diterima' => 0, 'status' => 'tidak_ada_penghuni']),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima')->assertJsonPath('data.hasil.1.hasil', 'diterima');
    }

    public function test_wajib_absen_masuk_sebelum_mencatat_kecuali_absen_dikirim_di_batch_yang_sama(): void
    {
        $petugas = $this->buatPetugas();
        ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas);
        $header = $this->loginMobile($petugas);
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qr)])
            ->assertJsonPath('data.hasil.0.kode', 'ABSEN_MASUK_DIPERLUKAN');

        // Pencatatan ditulis lebih dulu di array, tetapi server memproses absen masuk duluan.
        $this->push($header, [
            $this->itemPencatatan($tugas, $rumah, $qr),
            ['jenis' => 'absensi', 'id' => (string) Str::uuid(), 'data' => [
                'jadwal_id' => $jadwal->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-11-18T19:00:00+07:00',
            ]],
        ])->assertJsonPath('data.hasil.0.jenis', 'absensi')
            ->assertJsonPath('data.hasil.0.hasil', 'diterima')
            ->assertJsonPath('data.hasil.1.hasil', 'diterima');
    }

    public function test_qr_dicabut_sebelum_dipindai_ditolak_sesudahnya_diterima(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $rumah, 'qr' => $qrLama] = $this->buatRumahDenganQr();

        // Dipindai 19:00 (offline), QR diganti admin 19:30 → tetap sah.
        $dipindai = now()->subHour()->toIso8601String();
        $this->travel(-30)->minutes();
        app(BuatQrRumahAction::class)($rumah, $this->admin, 'Stiker rusak');
        $this->travel(30)->minutes();

        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qrLama, ['dicatat_at_perangkat' => $dipindai])])
            ->assertJsonPath('data.hasil.0.hasil', 'diterima');

        // Rumah lain: QR dicabut lalu baru dipindai → ditolak.
        ['rumah' => $rumah2, 'qr' => $qr2] = $this->buatRumahDenganQr();
        app(BuatQrRumahAction::class)($rumah2, $this->admin);
        $this->push($header, [$this->itemPencatatan($tugas, $rumah2, $qr2)])->assertJsonPath('data.hasil.0.kode', 'QR_DICABUT');
    }

    public function test_qr_rumah_lain_ditolak(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $rumah] = $this->buatRumahDenganQr();
        ['qr' => $qrLain] = $this->buatRumahDenganQr();

        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qrLain)])->assertJsonPath('data.hasil.0.kode', 'QR_TIDAK_VALID');
    }

    public function test_tagihan_harus_sesuai_nominal_yang_berlaku(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr(); // nominal 2000

        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qr, ['nominal_tagihan' => 500, 'nominal_diterima' => 500])])
            ->assertJsonPath('data.hasil.0.kode', 'TAGIHAN_TIDAK_SESUAI');

        // Admin menaikkan nominal saat petugas offline: tagihan lama (2000) masih diterima.
        app(SimpanRumahAction::class)($rumah, ['nominal_default' => 3000], $this->admin);
        $this->push($header, [$this->itemPencatatan($tugas, $rumah->refresh(), $qr, ['nominal_tagihan' => 2000, 'nominal_diterima' => 2000])])
            ->assertJsonPath('data.hasil.0.hasil', 'diterima');
    }

    public function test_tugas_petugas_lain_tidak_bisa_dipakai(): void
    {
        [, $tugasA] = $this->siap();
        [, , $headerB] = $this->siap();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $this->push($headerB, [$this->itemPencatatan($tugasA, $rumah, $qr)])->assertJsonPath('data.hasil.0.kode', 'TUGAS_TIDAK_VALID');
    }

    public function test_rumah_tidak_aktif_ditolak(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();
        $rumah->forceFill(['status_hunian' => 'tidak_aktif'])->save();

        $this->push($header, [$this->itemPencatatan($tugas, $rumah, $qr)])->assertJsonPath('data.hasil.0.kode', 'RUMAH_TIDAK_AKTIF');
    }

    public function test_format_item_salah_ditolak_per_item_tanpa_menggagalkan_batch(): void
    {
        [, $tugas, $header] = $this->siap();
        ['rumah' => $rumah, 'qr' => $qr] = $this->buatRumahDenganQr();

        $this->push($header, [
            ['jenis' => 'pencatatan', 'id' => (string) Str::uuid(), 'data' => ['tugas_id' => 'bukan-uuid']],
            $this->itemPencatatan($tugas, $rumah, $qr),
        ])->assertJsonPath('data.hasil.0.hasil', 'ditolak')
            ->assertJsonPath('data.hasil.0.kode', 'VALIDASI_GAGAL')
            ->assertJsonPath('data.hasil.1.hasil', 'diterima');
    }

    public function test_batch_terlalu_besar_ditolak(): void
    {
        [, , $header] = $this->siap();
        $items = array_map(fn () => ['jenis' => 'pencatatan', 'id' => (string) Str::uuid(), 'data' => ['x' => 1]], range(1, 201));

        $this->lupakanAutentikasi();
        $this->assertError($this->withHeaders($header)->postJson('/api/v1/mobile/sync/push', [
            'batch_id' => (string) Str::uuid(), 'items' => $items,
        ]), 422, 'VALIDASI_GAGAL');
    }
}
