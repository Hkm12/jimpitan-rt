<?php

namespace Tests\Feature\Jadwal;

use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Pengaturan\Models\Pengaturan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Tests\Concerns\MembuatDataOperasional;
use Tests\TestCase;

/**
 * Tutup otomatis Sabtu 24:00 (keputusan Ilham 2026-12-10): setelah hari tugas berganti,
 * kegiatan BARU ditolak TUGAS_SUDAH_TUTUP, tetapi sinkronisasi catatan yang dibuat pada
 * hari tugas tetap diterima; jalur bendahara (konfirmasi manual, denda) tidak rusak.
 * Sabtu uji: 5 Des 2026; "Minggu" = 6 Des 2026.
 */
class TutupTugasOtomatisTest extends TestCase
{
    use MembuatDataOperasional;

    private Zona $zona;

    private Rumah $rumah;

    private QrRumah $qr;

    private Petugas $hakim;

    /** @var array{jadwal: mixed, tugas: TugasPetugas} */
    private array $siap;

    /** @var array<string, string> */
    private array $header;

    protected function setUp(): void
    {
        parent::setUp();
        $this->bekukanWaktu('2026-12-05 19:00:00'); // Sabtu
        $this->zona = Zona::factory()->create(['nama' => 'Gang Wetan', 'urutan' => 1]);
        ['rumah' => $this->rumah, 'qr' => $this->qr] = $this->buatRumahDenganQr(['kode_rumah' => 'W-01', 'zona_id' => $this->zona->id]);
        $this->hakim = $this->buatPetugas(['nama' => 'Hakim']);
        $this->hakim->forceFill(['zona_id' => $this->zona->id])->save();
        $this->siap = $this->siapkanTugas($this->hakim, '2026-12-05', $this->zona->id);
        $this->header = $this->loginMobile($this->hakim, 'hp-hakim');
    }

    private function keMingguDanTutup(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-06 09:00:00', 'Asia/Jakarta'));
        $this->artisan('jimpitan:tutup-tugas')->assertExitCode(0);
        $this->assertSame(StatusTugas::Ditutup, $this->siap['tugas']->fresh()->status);
    }

    private function absenMasukSabtu(): void
    {
        $this->absenMasuk($this->header, $this->siap['jadwal']);
    }

    public function test_perintah_menutup_tugas_kemarin_idempoten_dan_tidak_menyentuh_tugas_hari_ini(): void
    {
        $raka = $this->buatPetugas(['nama' => 'Raka']);
        $milikRaka = $this->siapkanTugas($raka, '2026-12-06', $this->zona->id); // tugas Minggu

        $this->keMingguDanTutup();
        $this->artisan('jimpitan:tutup-tugas')->assertExitCode(0); // idempoten

        $this->assertSame(StatusTugas::Berlangsung, $milikRaka['tugas']->fresh()->status);
        $this->assertDatabaseHas('audit_log', ['aksi' => 'tugas.tutup_otomatis']);
    }

    public function test_sinkron_catatan_yang_dibuat_sabtu_diterima_setelah_tutup(): void
    {
        $this->absenMasukSabtu();
        $this->keMingguDanTutup();

        $this->push($this->header, [
            $this->itemPencatatan($this->siap['tugas'], $this->rumah, $this->qr, [
                'dicatat_at_perangkat' => '2026-12-05T20:15:00+07:00',
            ]),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima');
    }

    public function test_catatan_baru_yang_dibuat_minggu_ditolak_tugas_sudah_tutup(): void
    {
        $this->absenMasukSabtu();
        $this->keMingguDanTutup();

        $this->push($this->header, [
            $this->itemPencatatan($this->siap['tugas'], $this->rumah, $this->qr, [
                'dicatat_at_perangkat' => '2026-12-06T09:30:00+07:00',
            ]),
        ])->assertJsonPath('data.hasil.0.hasil', 'ditolak')
            ->assertJsonPath('data.hasil.0.kode', 'TUGAS_SUDAH_TUTUP');
    }

    public function test_batalkan_catatan_sabtu_setelah_tutup_tetap_diterima(): void
    {
        $this->absenMasukSabtu();
        $id = (string) Str::uuid();
        $this->push($this->header, [
            $this->itemPencatatan($this->siap['tugas'], $this->rumah, $this->qr, [], $id),
        ])->assertJsonPath('data.hasil.0.hasil', 'diterima');

        $this->keMingguDanTutup();

        $this->push($this->header, [[
            'jenis' => 'pencatatan', 'id' => $id, 'versi' => 2,
            'data' => ['aksi' => 'batalkan', 'tugas_id' => $this->siap['tugas']->id, 'alasan' => 'Salah rumah'],
        ]])->assertJsonPath('data.hasil.0.hasil', 'diterima');
    }

    public function test_absen_masuk_online_setelah_tutup_ditolak(): void
    {
        $this->keMingguDanTutup();

        $this->lupakanAutentikasi();
        $this->assertError(
            $this->withHeaders($this->header)->postJson('/api/v1/mobile/absensi/masuk', ['jadwal_id' => $this->siap['jadwal']->id]),
            409,
            'TUGAS_SUDAH_TUTUP',
        );
    }

    public function test_absen_masuk_offline_sabtu_yang_tersinkron_minggu_diterima(): void
    {
        $this->keMingguDanTutup();

        $this->push($this->header, [[
            'jenis' => 'absensi', 'id' => (string) Str::uuid(),
            'data' => ['jadwal_id' => $this->siap['jadwal']->id, 'aksi' => 'masuk', 'waktu_perangkat' => '2026-12-05T19:05:00+07:00'],
        ]])->assertJsonPath('data.hasil.0.hasil', 'diterima');
    }

    public function test_serahkan_setelah_tutup_ditolak_dengan_kode_khusus(): void
    {
        $this->absenMasukSabtu();
        $this->keMingguDanTutup();

        $this->lupakanAutentikasi();
        $this->assertError(
            $this->withHeaders($this->header)->postJson("/api/v1/mobile/tugas/{$this->siap['tugas']->id}/serahkan", [
                'uang_diserahkan' => 0, 'jumlah_pencatatan' => 0,
            ]),
            409,
            'TUGAS_SUDAH_TUTUP',
        );
    }

    public function test_denda_dan_konfirmasi_manual_tetap_bekerja_untuk_tugas_yang_ditutup(): void
    {
        Pengaturan::query()
            ->updateOrCreate(['kunci' => 'denda.berlaku_mulai'], ['nilai' => '2026-12-01']);

        // Raka: absen masuk Sabtu tetapi tidak menarik satu rumah pun.
        $raka = $this->buatPetugas(['nama' => 'Raka']);
        $siapRaka = $this->siapkanTugas($raka, '2026-12-05', $this->zona->id);
        $headerRaka = $this->loginMobile($raka, 'hp-raka');
        $this->absenMasuk($headerRaka, $siapRaka['jadwal']);

        // Hakim hadir dan menarik → tidak kena denda.
        $this->absenMasukSabtu();
        $this->push($this->header, [$this->itemPencatatan($this->siap['tugas'], $this->rumah, $this->qr)])
            ->assertJsonPath('data.hasil.0.hasil', 'diterima');

        $this->keMingguDanTutup();

        // Konfirmasi manual bendahara atas absensi Raka (tugasnya sudah Ditutup) tetap bisa.
        $absensiRaka = AbsensiPetugas::query()->where('jadwal_id', $siapRaka['jadwal']->id)->sole();
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin ??= $this->buatAdmin())
            ->postJson("/api/v1/admin/absensi/{$absensiRaka->id}/konfirmasi-kehadiran", [
                'catatan' => 'Hadir saat kumpul setor; malam itu tidak menarik rumah.',
            ])->assertOk()->assertJsonPath('data.dihitung_hadir', true);

        // Setelah masa tenggang, denda tetap bisa diproses untuk tugas yang ditutup:
        // dibuat petugas ketiga tanpa konfirmasi agar ada denda yang terbit.
        $fikri = $this->buatPetugas(['nama' => 'Fikri']);
        $siapFikri = $this->siapkanTugas($fikri, '2026-12-05', $this->zona->id);
        $headerFikri = $this->loginMobile($fikri, 'hp-fikri');
        // Absensi Fikri dibuat langsung sebagai baris Sabtu (ia absen masuk Sabtu, 0 penarikan).
        AbsensiPetugas::create([
            'jadwal_id' => $siapFikri['jadwal']->id, 'petugas_id' => $fikri->id,
            'waktu_masuk' => CarbonImmutable::parse('2026-12-05 19:10:00', 'Asia/Jakarta'),
            'sumber_masuk' => 'online', 'status' => 'masuk', 'perangkat_id' => null,
        ]);
        $siapFikri['tugas']->forceFill(['status' => StatusTugas::Ditutup])->save();

        $this->travelTo(CarbonImmutable::parse('2026-12-09 09:00:00', 'Asia/Jakarta'));
        $this->lupakanAutentikasi();
        $this->actingAs($this->admin)->postJson('/api/v1/admin/denda/proses')->assertOk()
            ->assertJsonPath('data.diterbitkan', 1); // hanya Fikri; Raka selamat oleh konfirmasi manual
    }

    public function test_tutup_periode_tetap_bisa_dengan_tugas_ditutup_otomatis(): void
    {
        $this->keMingguDanTutup();

        $this->lupakanAutentikasi();
        $this->actingAs($this->admin ??= $this->buatAdmin())
            ->postJson("/api/v1/admin/periode/{$this->siap['jadwal']->periode_id}/tutup")
            ->assertOk()
            ->assertJsonPath('data.status', 'ditutup');
    }
}
