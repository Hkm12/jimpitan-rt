<?php

namespace Tests\Concerns;

use App\Modules\Jadwal\Actions\BuatJadwalAction;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Actions\BuatPeriodeAction;
use App\Modules\QrRumah\Actions\BuatQrRumahAction;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Models\Rumah;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;

/**
 * Helper tes Tahap 2. Waktu tes dibekukan pada Rabu 18 Nov 2026 20:00 WIB (periode 2026-W47).
 */
trait MembuatDataOperasional
{
    protected const TANGGAL_TUGAS = '2026-11-18';

    protected User $admin;

    protected function bekukanWaktu(string $wib = '2026-11-18 20:00:00'): void
    {
        $this->travelTo(CarbonImmutable::parse($wib, 'Asia/Jakarta'));
    }

    /** @return array{jadwal: JadwalPetugas, tugas: TugasPetugas} */
    protected function siapkanTugas(Petugas $petugas, string $tanggal = self::TANGGAL_TUGAS, ?string $zonaId = null): array
    {
        $this->admin ??= $this->buatAdmin();
        ['periode' => $periode] = app(BuatPeriodeAction::class)(CarbonImmutable::parse($tanggal));

        $jadwal = app(BuatJadwalAction::class)([
            'periode_id' => $periode->id,
            'petugas_id' => $petugas->id,
            'tanggal_tugas' => $tanggal,
            'zona_id' => $zonaId,
        ], $this->admin);

        return ['jadwal' => $jadwal, 'tugas' => TugasPetugas::query()->where('jadwal_id', $jadwal->id)->sole()];
    }

    protected function buatRumahDenganQr(array $atribut = []): array
    {
        $this->admin ??= $this->buatAdmin();
        $rumah = Rumah::factory()->create($atribut + ['nominal_default' => 2000]);
        $qr = app(BuatQrRumahAction::class)($rumah, $this->admin);

        return ['rumah' => $rumah, 'qr' => $qr];
    }

    protected function absenMasuk(array $header, JadwalPetugas $jadwal): TestResponse
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($header)->postJson('/api/v1/mobile/absensi/masuk', ['jadwal_id' => $jadwal->id])->assertCreated();
    }

    protected function itemPencatatan(TugasPetugas $tugas, Rumah $rumah, ?QrRumah $qr, array $data = [], ?string $id = null, int $versi = 1): array
    {
        return [
            'jenis' => 'pencatatan',
            'id' => $id ?? (string) Str::uuid(),
            'versi' => $versi,
            'data' => $data + [
                'tugas_id' => $tugas->id,
                'rumah_id' => $rumah->id,
                'qr_token' => $qr?->isiQr(),
                'nominal_tagihan' => $rumah->nominal_default,
                'nominal_diterima' => $rumah->nominal_default,
                'status' => 'terkumpul',
                'metode_input' => $qr ? 'scan_qr' : 'manual',
                'catatan' => $qr ? null : 'QR rusak',
                'dicatat_at_perangkat' => now()->toIso8601String(),
            ],
        ];
    }

    protected function push(array $header, array $items, ?string $batchId = null): TestResponse
    {
        $this->lupakanAutentikasi();

        return $this->withHeaders($header)->postJson('/api/v1/mobile/sync/push', [
            'batch_id' => $batchId ?? (string) Str::uuid(),
            'items' => $items,
        ])->assertOk();
    }
}
