<?php

namespace App\Modules\Rumah\Actions;

use App\Core\Audit\AuditLogger;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use App\Modules\Pengguna\Models\User;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/**
 * Impor rumah dari CSV (WA-03, A-86). Kolom wajib: kode_rumah, alamat.
 * Kolom opsional: nomor_rumah, nama_kepala_keluarga, no_hp, nominal_default, zona, status_hunian, catatan.
 *
 * Aturan: semua-atau-tidak sama sekali — jika ada baris galat, tidak ada yang disimpan.
 * Kode rumah yang sudah ada dilewati. Zona dicocokkan berdasarkan nama (dibuat bila belum ada).
 * Mode pratinjau tidak menyimpan apa pun.
 */
final class ImporRumahAction
{
    public const MAKS_BARIS = 2000;

    public function __construct(private readonly SimpanRumahAction $simpanRumah) {}

    /**
     * @return array{pratinjau: bool, dibuat: int, dilewati: array<int, array{baris: int, kode_rumah: string}>, galat: array<int, array{baris: int, pesan: string}>, zona_baru: array<int, string>}
     */
    public function __invoke(string $isiCsv, bool $pratinjau, User $oleh): array
    {
        $baris = $this->bacaCsv($isiCsv);
        $hasil = ['pratinjau' => $pratinjau, 'dibuat' => 0, 'dilewati' => [], 'galat' => [], 'zona_baru' => []];

        if ($baris === null) {
            $hasil['galat'][] = ['baris' => 1, 'pesan' => 'Header CSV wajib memuat kolom kode_rumah dan alamat.'];

            return $hasil;
        }
        if (count($baris) > self::MAKS_BARIS) {
            $hasil['galat'][] = ['baris' => 0, 'pesan' => 'Maksimal '.self::MAKS_BARIS.' baris per impor.'];

            return $hasil;
        }

        $kodeAda = Rumah::query()->pluck('kode_rumah')->map(fn ($k) => mb_strtoupper($k))->flip();
        $zonaAda = Zona::query()->get()->keyBy(fn (Zona $z) => mb_strtolower($z->nama));
        $nominalBawaan = (int) DaftarPengaturan::ambil('jimpitan.nominal_default');
        $dilihat = [];
        $siap = [];

        foreach ($baris as $nomor => $data) {
            $data['kode_rumah'] = mb_strtoupper(trim((string) ($data['kode_rumah'] ?? '')));
            $v = Validator::make($data, [
                'kode_rumah' => ['required', 'string', 'max:20', 'regex:/^[A-Z0-9.\/-]+$/'],
                'alamat' => ['required', 'string', 'max:255'],
                'nomor_rumah' => ['nullable', 'string', 'max:20'],
                'nama_kepala_keluarga' => ['nullable', 'string', 'max:100'],
                'no_hp' => ['nullable', 'string', 'max:20', 'regex:/^[0-9+\-\s]+$/'],
                'nominal_default' => ['nullable', 'integer', 'min:0', 'max:10000000'],
                'zona' => ['nullable', 'string', 'max:50'],
                'status_hunian' => ['nullable', Rule::enum(StatusHunian::class)],
                'catatan' => ['nullable', 'string', 'max:1000'],
            ]);

            if ($v->fails()) {
                $hasil['galat'][] = ['baris' => $nomor, 'pesan' => $v->errors()->first()];

                continue;
            }
            if (isset($dilihat[$data['kode_rumah']])) {
                $hasil['galat'][] = ['baris' => $nomor, 'pesan' => "Kode rumah {$data['kode_rumah']} duplikat dengan baris {$dilihat[$data['kode_rumah']]}."];

                continue;
            }
            $dilihat[$data['kode_rumah']] = $nomor;

            if (isset($kodeAda[$data['kode_rumah']])) {
                $hasil['dilewati'][] = ['baris' => $nomor, 'kode_rumah' => $data['kode_rumah']];

                continue;
            }

            $namaZona = trim((string) ($data['zona'] ?? ''));
            if ($namaZona !== '' && ! $zonaAda->has(mb_strtolower($namaZona)) && ! in_array($namaZona, $hasil['zona_baru'], true)) {
                $hasil['zona_baru'][] = $namaZona;
            }

            $siap[] = $data + ['_zona' => $namaZona];
        }

        $hasil['dibuat'] = count($siap);
        if ($pratinjau || $hasil['galat'] !== []) {
            if ($hasil['galat'] !== []) {
                $hasil['dibuat'] = 0;
            }

            return $hasil;
        }

        DB::transaction(function () use ($siap, $zonaAda, $nominalBawaan, $oleh, &$hasil) {
            foreach ($siap as $data) {
                $zonaId = null;
                if ($data['_zona'] !== '') {
                    $kunci = mb_strtolower($data['_zona']);
                    $zonaAda[$kunci] ??= Zona::create(['nama' => $data['_zona']]);
                    $zonaId = $zonaAda[$kunci]->id;
                }

                ($this->simpanRumah)(null, [
                    'kode_rumah' => $data['kode_rumah'],
                    'alamat' => trim($data['alamat']),
                    'nomor_rumah' => $this->kosongJadiNull($data['nomor_rumah'] ?? null),
                    'nama_kepala_keluarga' => $this->kosongJadiNull($data['nama_kepala_keluarga'] ?? null),
                    'no_hp' => $this->kosongJadiNull($data['no_hp'] ?? null),
                    'nominal_default' => isset($data['nominal_default']) && $data['nominal_default'] !== '' ? (int) $data['nominal_default'] : $nominalBawaan,
                    'zona_id' => $zonaId,
                    'status_hunian' => $this->kosongJadiNull($data['status_hunian'] ?? null) ?? StatusHunian::Dihuni->value,
                    'catatan' => $this->kosongJadiNull($data['catatan'] ?? null),
                    'alasan_perubahan_nominal' => 'Impor CSV',
                ], $oleh);
            }

            AuditLogger::catat('rumah.impor', 'rumah', null, ['dibuat' => count($siap), 'dilewati' => count($hasil['dilewati']), 'zona_baru' => $hasil['zona_baru']], $oleh);
        });

        return $hasil;
    }

    /**
     * @return array<int, array<string, string>>|null baris diindeks nomor baris file (header = 1)
     */
    private function bacaCsv(string $isi): ?array
    {
        $isi = preg_replace('/^\xEF\xBB\xBF/', '', $isi);
        $baris = preg_split('/\r\n|\n|\r/', trim((string) $isi));
        if ($baris === false || $baris === [] || $baris[0] === '') {
            return null;
        }

        $pemisah = substr_count($baris[0], ';') > substr_count($baris[0], ',') ? ';' : ',';
        $header = array_map(fn ($h) => mb_strtolower(trim($h)), str_getcsv($baris[0], $pemisah, '"', ''));
        if (! in_array('kode_rumah', $header, true) || ! in_array('alamat', $header, true)) {
            return null;
        }

        $data = [];
        foreach (array_slice($baris, 1, null, true) as $i => $teks) {
            if (trim($teks) === '') {
                continue;
            }
            $nilai = str_getcsv($teks, $pemisah, '"', '');
            $data[$i + 1] = array_combine($header, array_pad(array_slice($nilai, 0, count($header)), count($header), ''));
        }

        return $data;
    }

    private function kosongJadiNull(?string $nilai): ?string
    {
        return $nilai === null || trim($nilai) === '' ? null : trim($nilai);
    }
}
