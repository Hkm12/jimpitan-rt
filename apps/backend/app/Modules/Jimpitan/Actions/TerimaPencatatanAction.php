<?php

namespace App\Modules\Jimpitan\Actions;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jadwal\Support\PenjagaTugas;
use App\Modules\Jimpitan\Enums\MetodeInput;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Jimpitan\Support\AturanPencatatan;
use App\Modules\Pengguna\Models\Perangkat;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\QrRumah\Enums\StatusQr;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\RiwayatNominalRumah;
use App\Modules\Rumah\Models\Rumah;
use App\Modules\Rumah\Models\Zona;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

/**
 * Menerima satu pencatatan dari perangkat (push sinkronisasi) secara idempoten.
 *
 * Hasil:
 *  - diterima : baru disimpan / versi lebih baru diperbarui
 *  - duplikat : sudah pernah diterima dengan versi yang sama atau lebih baru (aman dikirim ulang)
 *  - konflik  : rumah sudah punya pencatatan aktif lain pada periode ini DARI PETUGAS YANG SAMA
 *               → disimpan sebagai konflik (A-24; jalur idempotensi/koreksi lama, tidak berubah)
 * Pelanggaran aturan dilempar sebagai AturanBisnisException (→ hasil "ditolak"), termasuk:
 *  - DI_LUAR_ZONA (Kunci Zona Permanen, 2026-12-09): rumah berada di luar zona efektif petugas
 *    (petugas.zona_id, atau zona jadwal tugas sebagai cadangan).
 *  - RUMAH_SUDAH_DICATAT (2026-12-09): rumah sudah dicatat PETUGAS LAIN pada periode ini →
 *    ditolak dengan nama + jam pencatat pertama; tidak ada baris konflik baru.
 *  - TUGAS_SUDAH_TUTUP (2026-12-10): tugas sudah ditutup otomatis (Sabtu 24:00) dan kegiatan
 *    ini dibuat SETELAH hari tugas. Catatan yang dibuat pada hari tugas tetap diterima
 *    walau tersinkron menyusul (lihat PenjagaTugas).
 * Harus dipanggil di dalam transaksi database.
 */
final class TerimaPencatatanAction
{
    public const DITERIMA = 'diterima';

    public const DUPLIKAT = 'duplikat';

    public const KONFLIK = 'konflik';

    /**
     * @param  array<string, mixed>  $data  sudah lolos validasi format
     * @return array{hasil: string, pencatatan: PencatatanJimpitan, info?: array<string, mixed>}
     */
    public function __invoke(string $id, int $versi, array $data, Petugas $petugas, ?Perangkat $perangkat, ?string $batchId): array
    {
        $tugas = TugasPetugas::query()->with(['periode', 'jadwal'])->lockForUpdate()->find($data['tugas_id']);
        if ($tugas === null || $tugas->petugas_id !== $petugas->id) {
            throw new AturanBisnisException('TUGAS_TIDAK_VALID', 'Tugas tidak ditemukan untuk petugas ini.');
        }

        $ada = PencatatanJimpitan::query()->lockForUpdate()->find($id);
        if (($data['aksi'] ?? null) === 'batalkan' && $ada === null) {
            throw new AturanBisnisException('PENCATATAN_TIDAK_DITEMUKAN', 'Pencatatan yang akan dibatalkan tidak ditemukan di server.');
        }
        if ($ada !== null) {
            if ($ada->petugas_id !== $petugas->id) {
                throw new AturanBisnisException('ID_SUDAH_DIPAKAI', 'ID pencatatan sudah dipakai data lain.');
            }
            // Pembatalan oleh petugas sendiri (desain 2026-12-08): koreksi diri sebelum tugas
            // diserahkan. Rumah bebas dicatat ulang (catatan baru) setelah dibatalkan.
            // Pengecualian tutup otomatis (2026-12-10): pembatalan atas catatan yang dibuat
            // pada hari tugas tetap diterima walau tugas sudah ditutup otomatis, karena ia
            // koreksi atas kegiatan hari tugas yang tersinkron menyusul — bukan kegiatan baru.
            if (($data['aksi'] ?? null) === 'batalkan') {
                if ($ada->status_data === StatusData::Dibatalkan) {
                    return ['hasil' => self::DUPLIKAT, 'pencatatan' => $ada];
                }
                $pengecualianTutup = PenjagaTugas::sudahTutup($tugas)
                    && PenjagaTugas::sinkronMasihDiterima($tugas, CarbonImmutable::instance($ada->dicatat_at_perangkat));
                if (! $tugas->status->bisaDiubahPetugas() && ! $pengecualianTutup) {
                    throw new AturanBisnisException('TUGAS_TERKUNCI', 'Tugas sudah diserahkan sehingga pencatatan tidak bisa dibatalkan.');
                }
                $lama = $ada->status_data->value;
                $ada->forceFill([
                    'status_data' => StatusData::Dibatalkan,
                    'dibatalkan_oleh' => $petugas->user_id,
                    'dibatalkan_at' => now(),
                    'alasan_batal' => 'Dibatalkan oleh petugas sendiri',
                    'dibatalkan_via' => 'petugas',
                    'versi' => max($versi, $ada->versi + 1),
                    'perangkat_id' => $perangkat?->id,
                    'sync_batch_id' => $batchId,
                ])->save();
                AuditLogger::catat('pencatatan.batal_oleh_petugas', $ada, ['status_data' => $lama], ['status_data' => 'dibatalkan']);

                return ['hasil' => self::DITERIMA, 'pencatatan' => $ada];
            }
            if ($versi <= $ada->versi) {
                return ['hasil' => self::DUPLIKAT, 'pencatatan' => $ada];
            }
            if ($ada->status_data === StatusData::Dibatalkan) {
                throw new AturanBisnisException('PENCATATAN_DIBATALKAN', 'Pencatatan ini sudah dibatalkan Admin dan tidak dapat diubah.');
            }
            if ($ada->rumah_id !== $data['rumah_id'] || $ada->tugas_id !== $data['tugas_id']) {
                throw new AturanBisnisException('PERUBAHAN_TIDAK_DIIZINKAN', 'Rumah atau tugas pada pencatatan tidak boleh diubah. Batalkan dan buat pencatatan baru.');
            }
        }

        $dicatatAt = CarbonImmutable::parse($data['dicatat_at_perangkat'])->utc();
        $this->pastikanTugasTerbuka($tugas, $ada, $dicatatAt);

        $rumah = Rumah::withTrashed()->find($data['rumah_id']);
        if ($rumah === null || $rumah->trashed()) {
            throw new AturanBisnisException('RUMAH_TIDAK_DITEMUKAN', 'Rumah tidak ditemukan atau sudah dihapus.');
        }
        if ($rumah->status_hunian === StatusHunian::TidakAktif) {
            throw new AturanBisnisException('RUMAH_TIDAK_AKTIF', "Rumah {$rumah->kode_rumah} berstatus tidak aktif.");
        }

        $status = StatusPencatatan::from($data['status']);
        $metode = MetodeInput::from($data['metode_input']);
        $qr = $metode === MetodeInput::ScanQr ? $this->qrValid($data['qr_token'] ?? null, $rumah, $dicatatAt) : null;

        $tagihan = (int) $data['nominal_tagihan'];
        $this->pastikanTagihanSah($tagihan, $rumah, $tugas);

        $galat = AturanPencatatan::periksa($status, $tagihan, (int) $data['nominal_diterima'], $metode, $data['catatan'] ?? null);
        if ($galat !== []) {
            throw new AturanBisnisException('VALIDASI_GAGAL', collect($galat)->flatten()->first(), 422, $galat);
        }

        $this->pastikanZonaPetugas($petugas, $tugas, $rumah);

        $nilai = [
            'nominal_tagihan' => $tagihan,
            'nominal_diterima' => (int) $data['nominal_diterima'],
            'status' => $status,
            'metode_input' => $metode,
            'qr_rumah_id' => $qr?->id,
            'catatan' => blank($data['catatan'] ?? null) ? null : trim($data['catatan']),
            'dicatat_at_perangkat' => $dicatatAt,
            'versi' => $versi,
            'perangkat_id' => $perangkat?->id,
            'sync_batch_id' => $batchId,
        ];

        if ($ada !== null) {
            $ada->fill($nilai)->save();

            return ['hasil' => self::DITERIMA, 'pencatatan' => $ada];
        }

        return $this->simpanBaru($id, $nilai, $tugas, $rumah, $petugas);
    }

    /**
     * @param  array<string, mixed>  $nilai
     * @return array{hasil: string, pencatatan: PencatatanJimpitan, info?: array<string, mixed>}
     */
    private function simpanBaru(string $id, array $nilai, TugasPetugas $tugas, Rumah $rumah, Petugas $petugas): array
    {
        $atribut = $nilai + [
            'id' => $id,
            'periode_id' => $tugas->periode_id,
            'rumah_id' => $rumah->id,
            'tugas_id' => $tugas->id,
            'petugas_id' => $petugas->id,
            'diterima_server_at' => now(),
        ];

        $aktifLain = $this->pencatatanAktifLain($tugas->periode_id, $rumah->id);
        if ($aktifLain === null) {
            try {
                // Savepoint: jika bentrok dengan transaksi lain, simpan sebagai konflik.
                $baru = DB::transaction(fn () => PencatatanJimpitan::create($atribut + ['status_data' => StatusData::Aktif]));

                return ['hasil' => self::DITERIMA, 'pencatatan' => $baru];
            } catch (UniqueConstraintViolationException) {
                $aktifLain = $this->pencatatanAktifLain($tugas->periode_id, $rumah->id);
            }
        }

        // Anti-ganda (2026-12-09): pencatat pertama adalah petugas LAIN → tolak, jangan
        // buat baris konflik. Pencatat pertama petugas yang sama → alur konflik lama.
        if ($aktifLain !== null && $aktifLain->petugas_id !== $petugas->id) {
            throw $this->galatSudahDicatat($aktifLain, $rumah);
        }

        $baru = PencatatanJimpitan::create($atribut + ['status_data' => StatusData::Konflik]);

        return [
            'hasil' => self::KONFLIK,
            'pencatatan' => $baru,
            'info' => [
                'kode_rumah' => $rumah->kode_rumah,
                'sudah_dicatat_oleh' => $aktifLain?->petugas?->kode_petugas,
                'pencatatan_aktif_id' => $aktifLain?->id,
            ],
        ];
    }

    private function pencatatanAktifLain(string $periodeId, string $rumahId): ?PencatatanJimpitan
    {
        return PencatatanJimpitan::query()->with('petugas.user')
            ->where('periode_id', $periodeId)
            ->where('rumah_id', $rumahId)
            ->where('status_data', StatusData::Aktif->value)
            ->first();
    }

    /**
     * Kunci Zona Permanen (2026-12-09): petugas hanya boleh mencatat rumah di zona
     * efektifnya = penempatan permanen (petugas.zona_id); bila belum terisi, zona pada
     * jadwal tugas ini. Rumah tanpa zona atau petugas tanpa zona efektif tidak ditolak.
     */
    private function pastikanZonaPetugas(Petugas $petugas, TugasPetugas $tugas, Rumah $rumah): void
    {
        if ($rumah->zona_id === null) {
            return;
        }

        $zonaEfektifId = $petugas->zona_id ?? $tugas->jadwal?->zona_id;
        if ($zonaEfektifId === null || $zonaEfektifId === $rumah->zona_id) {
            return;
        }

        $namaZonaRumah = Zona::withTrashed()->find($rumah->zona_id)?->nama;
        $namaZonaPetugas = Zona::withTrashed()->find($zonaEfektifId)?->nama;

        throw new AturanBisnisException(
            'DI_LUAR_ZONA',
            "Rumah ini di {$namaZonaRumah}. Zona tugasmu {$namaZonaPetugas}, jadi rumah ini hanya bisa dilihat, tidak bisa dicatat.",
        );
    }

    /** Penolakan anti-ganda dengan keterangan pencatat pertama (nama + jam WIB). */
    private function galatSudahDicatat(PencatatanJimpitan $aktifLain, Rumah $rumah): AturanBisnisException
    {
        $nama = $aktifLain->petugas?->user?->nama ?? $aktifLain->petugas?->kode_petugas ?? '-';
        $jam = CarbonImmutable::instance($aktifLain->dicatat_at_perangkat)
            ->setTimezone(WaktuServer::zona())->format('H:i');

        return new AturanBisnisException(
            'RUMAH_SUDAH_DICATAT',
            "Rumah {$rumah->kode_rumah} sudah dicatat oleh {$nama} pukul {$jam}.",
        );
    }

    /**
     * Gerbang keadaan tugas sebelum pencatatan diterima.
     *
     * Tutup otomatis (2026-12-10): bila tugas sudah ditutup otomatis (status Ditutup, atau
     * masih terbuka tetapi hari tugas sudah lewat), yang menentukan adalah WAKTU BUAT
     * kegiatan ini — untuk baris yang sudah ada di server dipakai cap tersimpan (fakta
     * yang sudah diterima server), untuk baris baru dipakai dicatat_at_perangkat payload.
     * Kegiatan yang dibuat pada hari tugas tetap lolos ke pemeriksaan lama di bawah
     * (periode dibuka + wajib absen masuk); yang dibuat sesudahnya ditolak TUGAS_SUDAH_TUTUP.
     */
    private function pastikanTugasTerbuka(TugasPetugas $tugas, ?PencatatanJimpitan $ada, CarbonImmutable $dicatatAt): void
    {
        if ($tugas->status === StatusTugas::Dibatalkan) {
            throw new AturanBisnisException('TUGAS_DIBATALKAN', 'Jadwal/tugas ini sudah dibatalkan Admin.');
        }
        if (PenjagaTugas::sudahTutup($tugas)) {
            $dibuatPada = $ada !== null ? CarbonImmutable::instance($ada->dicatat_at_perangkat) : $dicatatAt;
            PenjagaTugas::pastikanSinkronMasihDiterima($tugas, $dibuatPada);
        } elseif (! $tugas->status->bisaDiubahPetugas()) {
            throw new AturanBisnisException('TUGAS_TERKUNCI', 'Tugas sudah diserahkan sehingga pencatatan terkunci.');
        }
        if (! $tugas->periode->dibuka()) {
            throw new AturanBisnisException('PERIODE_DITUTUP', "Periode {$tugas->periode->kode} sudah ditutup.");
        }
        // A-43: wajib absen masuk sebelum mencatat.
        if (! AbsensiPetugas::query()->where('jadwal_id', $tugas->jadwal_id)->exists()) {
            throw new AturanBisnisException('ABSEN_MASUK_DIPERLUKAN', 'Lakukan absen masuk sebelum mencatat jimpitan.');
        }
    }

    /**
     * QR harus milik rumah ini dan masih aktif — atau baru dicabut SETELAH dipindai (petugas offline).
     */
    private function qrValid(?string $isiQr, Rumah $rumah, CarbonImmutable $dicatatAt): QrRumah
    {
        $prefix = (string) config('jimpitan.qr.prefix');
        if ($isiQr === null || ! str_starts_with($isiQr, $prefix)) {
            throw new AturanBisnisException('QR_TIDAK_VALID', 'Format QR tidak dikenal.');
        }

        $qr = QrRumah::query()->where('token', substr($isiQr, strlen($prefix)))->first();
        if ($qr === null || $qr->rumah_id !== $rumah->id) {
            throw new AturanBisnisException('QR_TIDAK_VALID', "QR tidak cocok dengan rumah {$rumah->kode_rumah}.");
        }
        if ($qr->status === StatusQr::Dicabut && $qr->dicabut_at->lte($dicatatAt)) {
            throw new AturanBisnisException('QR_DICABUT', "QR rumah {$rumah->kode_rumah} sudah dicabut. Gunakan QR terbaru atau input manual.");
        }

        return $qr;
    }

    /**
     * A-87: tagihan dari perangkat harus sama dengan nominal default rumah yang berlaku,
     * atau nominal yang berlaku sebelum/selama periode (bila Admin mengubahnya saat petugas offline).
     */
    private function pastikanTagihanSah(int $tagihan, Rumah $rumah, TugasPetugas $tugas): void
    {
        if ($tagihan === $rumah->nominal_default) {
            return;
        }

        $mulaiPeriode = CarbonImmutable::parse($tugas->periode->tanggal_mulai->toDateString(), WaktuServer::zona())->utc();
        $pernahBerlaku = RiwayatNominalRumah::query()
            ->where('rumah_id', $rumah->id)
            ->where('created_at', '>=', $mulaiPeriode)
            ->where(fn ($q) => $q->where('nominal_lama', $tagihan)->orWhere('nominal_baru', $tagihan))
            ->exists();

        if (! $pernahBerlaku) {
            throw new AturanBisnisException(
                'TAGIHAN_TIDAK_SESUAI',
                "Nominal tagihan rumah {$rumah->kode_rumah} sudah berubah menjadi {$rumah->nominal_default}. Sinkronkan data lalu catat ulang.",
                detail: ['nominal_default' => $rumah->nominal_default],
            );
        }
    }
}
