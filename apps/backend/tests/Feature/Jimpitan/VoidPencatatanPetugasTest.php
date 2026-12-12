<?php

namespace Tests\Feature\Jimpitan;

use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Koreksi diri petugas (desain 2026-12-08): petugas dapat membatalkan catatan MILIKNYA sendiri
 * lewat sinkronisasi (aksi=batalkan) selama tugasnya belum diserahkan. Catatan yang dibatalkan
 * tidak lagi mengunci rumah — rumah bebas dicatat ulang. Pembatalan oleh Admin tetap terpisah
 * dan kini dibedakan lewat kolom dibatalkan_via.
 */
class VoidPencatatanPetugasTest extends TestCase
{
    use MembuatDataOperasional;

    private const SABTU = '2026-11-21';

    /** @var array<string, array{petugas: Petugas, jadwal: JadwalPetugas, tugas: TugasPetugas, header: array<string, string>}> */
    private array $p = [];

    private array $rumahQr;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-11-21 19:30:00');
        $blokA = Zona::factory()->create(['nama' => 'Blok A', 'urutan' => 1]);
        $this->rumahQr = $this->buatRumahDenganQr(['kode_rumah' => 'A-01', 'zona_id' => $blokA->id]);

        foreach (['budi', 'siti'] as $nama) {
            $petugas = $this->buatPetugas(['nama' => ucfirst($nama)]);
            ['jadwal' => $jadwal, 'tugas' => $tugas] = $this->siapkanTugas($petugas, self::SABTU, $blokA->id);
            $header = $this->loginMobile($petugas, "hp-{$nama}");
            $this->absenMasuk($header, $jadwal);
            $this->p[$nama] = ['petugas' => $petugas, 'jadwal' => $jadwal, 'tugas' => $tugas, 'header' => $header];
        }
    }

    private function itemBatalkan(array $siapa, string $pencatatanId, int $versi = 2): array
    {
        return [
            'jenis' => 'pencatatan',
            'id' => $pencatatanId,
            'versi' => $versi,
            'data' => ['tugas_id' => $siapa['tugas']->id, 'aksi' => 'batalkan'],
        ];
    }

    public function test_petugas_membatalkan_catatan_sendiri_dan_rumah_bisa_dicatat_ulang(): void
    {
        $id = (string) Str::uuid();
        $this->push($this->p['budi']['header'], [
            $this->itemPencatatan($this->p['budi']['tugas'], $this->rumahQr['rumah'], $this->rumahQr['qr'], [], $id),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima');

        $this->push($this->p['budi']['header'], [$this->itemBatalkan($this->p['budi'], $id)])
            ->assertJsonPath('data.hasil.0.hasil', 'diterima')
            ->assertJsonPath('data.hasil.0.data.status_data', 'dibatalkan')
            ->assertJsonPath('data.hasil.0.data.dibatalkan_via', 'petugas');

        $catatan = PencatatanJimpitan::query()->findOrFail($id);
        $this->assertSame('dibatalkan', $catatan->status_data->value);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'pencatatan.batal_oleh_petugas']);

        // Rumah bebas: Siti mencatatnya sebagai data aktif baru, bukan konflik.
        $this->push($this->p['siti']['header'], [
            $this->itemPencatatan($this->p['siti']['tugas'], $this->rumahQr['rumah'], $this->rumahQr['qr']),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima');
    }

    public function test_batalkan_setelah_tugas_diserahkan_ditolak(): void
    {
        $id = (string) Str::uuid();
        $this->push($this->p['budi']['header'], [
            $this->itemPencatatan($this->p['budi']['tugas'], $this->rumahQr['rumah'], $this->rumahQr['qr'], [], $id),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima');

        $this->lupakanAutentikasi();
        $this->withHeaders($this->p['budi']['header'])->postJson('/api/v1/mobile/absensi/pulang', ['jadwal_id' => $this->p['budi']['jadwal']->id])->assertCreated();
        $this->lupakanAutentikasi();
        $this->withHeaders($this->p['budi']['header'])->postJson("/api/v1/mobile/tugas/{$this->p['budi']['tugas']->id}/serahkan", [
            'uang_diserahkan' => 2000, 'jumlah_pencatatan' => 1,
        ])->assertOk();

        $this->push($this->p['budi']['header'], [$this->itemBatalkan($this->p['budi'], $id)])
            ->assertJsonPath('data.hasil.0.hasil', 'ditolak')
            ->assertJsonPath('data.hasil.0.kode', 'TUGAS_TERKUNCI');
    }

    public function test_batalkan_catatan_petugas_lain_ditolak(): void
    {
        $id = (string) Str::uuid();
        $this->push($this->p['siti']['header'], [
            $this->itemPencatatan($this->p['siti']['tugas'], $this->rumahQr['rumah'], $this->rumahQr['qr'], [], $id),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima');

        $this->push($this->p['budi']['header'], [$this->itemBatalkan($this->p['budi'], $id)])
            ->assertJsonPath('data.hasil.0.hasil', 'ditolak')
            ->assertJsonPath('data.hasil.0.kode', 'ID_SUDAH_DIPAKAI');

        $this->assertSame('aktif', PencatatanJimpitan::query()->findOrFail($id)->status_data->value);
    }
}
