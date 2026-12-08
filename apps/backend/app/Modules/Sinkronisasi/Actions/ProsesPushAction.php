<?php

namespace App\Modules\Sinkronisasi\Actions;

use App\Core\Exceptions\AturanBisnisException;
use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Actions\CatatAbsensiAction;
use App\Modules\Absensi\Enums\SumberAbsensi;
use App\Modules\Jimpitan\Actions\TerimaPencatatanAction;
use App\Modules\Jimpitan\Enums\MetodeInput;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Jimpitan\Http\Resources\PencatatanMobileResource;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Sinkronisasi\Models\SyncBatch;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Throwable;

/**
 * Memproses batch push dari Android (docs/05-api-konvensi.md §6).
 *
 * Setiap item diproses dalam transaksinya sendiri (bukan all-or-nothing). Hasil per item:
 *   diterima | duplikat | konflik | ditolak (jangan dikirim ulang) | tunda (kirim ulang nanti).
 * Urutan pemrosesan: absen masuk → pencatatan → absen pulang, agar aturan "wajib absen masuk" terpenuhi.
 */
final class ProsesPushAction
{
    /** Kode galat yang bersifat sementara: klien boleh mengirim ulang. */
    private const KODE_TUNDA = ['JAM_SERVER_BELUM_SINKRON', 'KESALAHAN_SERVER'];

    public function __construct(
        private readonly TerimaPencatatanAction $terimaPencatatan,
        private readonly CatatAbsensiAction $catatAbsensi,
    ) {}

    /**
     * @param  array{batch_id: string, items: array<int, array<string, mixed>>}  $payload
     * @return array<string, mixed>
     */
    public function __invoke(array $payload, Petugas $petugas, Perangkat $perangkat, Request $request): array
    {
        $batchId = $payload['batch_id'];
        SyncBatch::query()->firstOrCreate(['id' => $batchId], [
            'perangkat_id' => $perangkat->id,
            'user_id' => $petugas->user_id,
            'diterima_at' => now(),
        ]);

        $hasil = [];
        foreach ($this->urutkan($payload['items']) as $item) {
            $hasil[] = $this->prosesItem($item, $petugas, $perangkat, $batchId, $request);
        }

        $hitung = collect($hasil)->countBy('hasil');
        SyncBatch::query()->whereKey($batchId)->update([
            'jumlah_item' => count($hasil),
            'jumlah_diterima' => $hitung['diterima'] ?? 0,
            'jumlah_duplikat' => $hitung['duplikat'] ?? 0,
            'jumlah_konflik' => $hitung['konflik'] ?? 0,
            'jumlah_ditolak' => $hitung['ditolak'] ?? 0,
            'jumlah_tunda' => $hitung['tunda'] ?? 0,
            'ringkasan' => json_encode(collect($hasil)->whereIn('hasil', ['ditolak', 'tunda', 'konflik'])
                ->map(fn ($h) => array_intersect_key($h, array_flip(['id', 'jenis', 'hasil', 'kode'])))->values()->all()),
        ]);
        $perangkat->forceFill(['terakhir_sync_at' => now()])->save();

        return ['batch_id' => $batchId, 'waktu_server' => WaktuServer::iso(WaktuServer::sekarang()), 'hasil' => $hasil];
    }

    /**
     * @param  array<string, mixed>  $item
     * @return array<string, mixed>
     */
    private function prosesItem(array $item, Petugas $petugas, Perangkat $perangkat, string $batchId, Request $request): array
    {
        $dasar = ['id' => $item['id'], 'jenis' => $item['jenis']];

        try {
            $this->validasiData($item);

            return $dasar + DB::transaction(fn () => $item['jenis'] === 'pencatatan'
                ? $this->prosesPencatatan($item, $petugas, $perangkat, $batchId, $request)
                : $this->prosesAbsensi($item, $petugas, $perangkat));
        } catch (AturanBisnisException $e) {
            return $dasar + array_filter([
                'hasil' => in_array($e->kode, self::KODE_TUNDA, true) ? 'tunda' : 'ditolak',
                'kode' => $e->kode,
                'pesan' => $e->getMessage(),
                'detail' => $e->detail,
            ], fn ($v) => $v !== null);
        } catch (Throwable $e) {
            report($e);

            return $dasar + ['hasil' => 'tunda', 'kode' => 'KESALAHAN_SERVER', 'pesan' => 'Terjadi kesalahan pada server. Data akan dikirim ulang.'];
        }
    }

    /** @param array<string, mixed> $item */
    private function prosesPencatatan(array $item, Petugas $petugas, Perangkat $perangkat, string $batchId, Request $request): array
    {
        $r = ($this->terimaPencatatan)($item['id'], (int) ($item['versi'] ?? 1), $item['data'], $petugas, $perangkat, $batchId);

        $keluaran = [
            'hasil' => $r['hasil'],
            'data' => (new PencatatanMobileResource($r['pencatatan']))->resolve($request),
        ];
        if ($r['hasil'] === TerimaPencatatanAction::KONFLIK) {
            $keluaran['kode'] = 'RUMAH_SUDAH_DICATAT';
            $keluaran['pesan'] = "Rumah {$r['info']['kode_rumah']} sudah dicatat"
                .($r['info']['sudah_dicatat_oleh'] ? " oleh petugas {$r['info']['sudah_dicatat_oleh']}" : '')
                .'. Admin akan memilih data yang berlaku.';
        }

        return $keluaran;
    }

    /** @param array<string, mixed> $item */
    private function prosesAbsensi(array $item, Petugas $petugas, Perangkat $perangkat): array
    {
        $data = $item['data'];
        $r = ($this->catatAbsensi)(
            $data['aksi'],
            $data['jadwal_id'],
            $petugas,
            $perangkat,
            SumberAbsensi::Offline,
            CarbonImmutable::parse($data['waktu_perangkat'])->utc(),
            isset($data['offset_server_ms']) ? (int) $data['offset_server_ms'] : null,
            $data['aksi'] === CatatAbsensiAction::MASUK ? $item['id'] : null,
        );

        return [
            'hasil' => $r['duplikat'] ? 'duplikat' : 'diterima',
            'data' => [
                'absensi_id' => $r['absensi']->id,
                'status' => $r['absensi']->status->value,
                'waktu_masuk' => WaktuServer::iso($r['absensi']->waktu_masuk),
                'waktu_pulang' => WaktuServer::iso($r['absensi']->waktu_pulang),
            ],
        ];
    }

    /** @param array<string, mixed> $item */
    private function validasiData(array $item): void
    {
        // Pembatalan oleh petugas tidak butuh data pencatatan lengkap (catatan sudah ada di server).
        if (($item['data']['aksi'] ?? null) === 'batalkan') {
            $v = Validator::make(is_array($item['data'] ?? null) ? $item['data'] : [], [
                'tugas_id' => ['required', 'uuid'],
                'aksi' => ['required', Rule::in(['batalkan'])],
            ]);
            if ($v->fails()) {
                throw new AturanBisnisException('VALIDASI_GAGAL', $v->errors()->first(), 422, $v->errors()->toArray());
            }

            return;
        }

        $aturan = $item['jenis'] === 'pencatatan'
            ? [
                'tugas_id' => ['required', 'uuid'],
                'rumah_id' => ['required', 'uuid'],
                'qr_token' => ['nullable', 'string', 'max:100'],
                'nominal_tagihan' => ['required', 'integer', 'min:0', 'max:10000000'],
                'nominal_diterima' => ['required', 'integer', 'min:0', 'max:10000000'],
                'status' => ['required', Rule::enum(StatusPencatatan::class)],
                'metode_input' => ['required', Rule::enum(MetodeInput::class)],
                'catatan' => ['nullable', 'string', 'max:1000'],
                'dicatat_at_perangkat' => ['required', 'date'],
            ]
            : [
                'jadwal_id' => ['required', 'uuid'],
                'aksi' => ['required', Rule::in([CatatAbsensiAction::MASUK, CatatAbsensiAction::PULANG])],
                'waktu_perangkat' => ['required', 'date'],
                'offset_server_ms' => ['nullable', 'integer', 'between:-86400000,86400000'],
            ];

        $v = Validator::make(is_array($item['data'] ?? null) ? $item['data'] : [], $aturan);
        if ($v->fails()) {
            throw new AturanBisnisException('VALIDASI_GAGAL', $v->errors()->first(), 422, $v->errors()->toArray());
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     * @return array<int, array<string, mixed>>
     */
    private function urutkan(array $items): array
    {
        $prioritas = function (array $item): int {
            if ($item['jenis'] === 'absensi') {
                return ($item['data']['aksi'] ?? null) === CatatAbsensiAction::PULANG ? 2 : 0;
            }

            return 1;
        };

        return collect($items)->sortBy([fn ($a, $b) => $prioritas($a) <=> $prioritas($b)])->values()->all();
    }
}
