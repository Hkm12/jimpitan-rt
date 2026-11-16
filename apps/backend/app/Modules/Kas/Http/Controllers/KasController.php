<?php

namespace App\Modules\Kas\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Kas\Actions\CatatKasAction;
use App\Modules\Kas\Actions\UbahStatusKasAction;
use App\Modules\Kas\Enums\BukuKas;
use App\Modules\Kas\Enums\JenisKas;
use App\Modules\Kas\Enums\StatusKas;
use App\Modules\Kas\Enums\SumberKas;
use App\Modules\Kas\Http\Resources\KasResource;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Kas\Models\KategoriKas;
use App\Modules\Kas\Support\SaldoKas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** WA-11: Buku kas (masuk & keluar). */
class KasController extends Controller
{
    private const RELASI = ['kategori', 'transaksiAsal', 'pembalik', 'pembuat', 'pemverifikasi'];

    private const DISK = 'local';

    public function index(Request $request): JsonResponse
    {
        $filter = $request->validate([
            'buku' => ['sometimes', Rule::enum(BukuKas::class)],
            'dari' => ['sometimes', 'date_format:Y-m-d'],
            'sampai' => ['sometimes', 'date_format:Y-m-d'],
            'jenis' => ['sometimes', Rule::enum(JenisKas::class)],
            'status' => ['sometimes', Rule::enum(StatusKas::class)],
            'sumber' => ['sometimes', Rule::enum(SumberKas::class)],
            'kategori_id' => ['sometimes', 'uuid'],
            'cari' => ['sometimes', 'string', 'max:100'],
        ]);

        $data = KasTransaksi::query()->with(self::RELASI)
            ->when($filter['buku'] ?? null, fn ($q, $v) => $q->where('buku', $v))
            ->when($filter['dari'] ?? null, fn ($q, $v) => $q->where('tanggal', '>=', $v))
            ->when($filter['sampai'] ?? null, fn ($q, $v) => $q->where('tanggal', '<=', $v))
            ->when($filter['jenis'] ?? null, fn ($q, $v) => $q->where('jenis', $v))
            ->when($filter['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filter['sumber'] ?? null, fn ($q, $v) => $q->where('sumber', $v))
            ->when($filter['kategori_id'] ?? null, fn ($q, $v) => $q->where('kategori_id', $v))
            ->when($filter['cari'] ?? null, fn ($q, $v) => $q->where(fn ($q) => $q
                ->whereRaw('nomor ILIKE ?', ["%{$v}%"])->orWhereRaw('keterangan ILIKE ?', ["%{$v}%"])))
            ->orderByDesc('tanggal')->orderByDesc('nomor')
            ->paginate($this->perHalaman($request), ['*'], 'halaman', $this->halaman($request));

        return ApiResponse::paginasi($data, KasResource::class);
    }

    public function saldo(Request $request): JsonResponse
    {
        $data = $request->validate([
            'sampai' => ['sometimes', 'date_format:Y-m-d'],
            'buku' => ['sometimes', Rule::enum(BukuKas::class)],
        ]);

        return ApiResponse::data(SaldoKas::hitung($data['sampai'] ?? null, buku: BukuKas::tryFrom($data['buku'] ?? '') ?? BukuKas::KasRt));
    }

    /** Transaksi manual dibuat sebagai draft (A-34). Lampiran opsional (A-37). */
    public function store(Request $request, CatatKasAction $catat): JsonResponse
    {
        $data = $this->validasi($request, null);

        $kas = DB::transaction(function () use ($data, $request, $catat) {
            $kategori = $this->kategoriManual($data['kategori_id'], JenisKas::from($data['jenis']));

            return $catat([
                'buku' => BukuKas::tryFrom($data['buku'] ?? '') ?? BukuKas::KasRt,
                'tanggal' => $data['tanggal'],
                'jenis' => $kategori->jenis,
                'kategori_id' => $kategori->id,
                'nominal' => (int) $data['nominal'],
                'keterangan' => $data['keterangan'],
                'lampiran_path' => $this->simpanLampiran($request->file('lampiran')),
            ], SumberKas::Manual, StatusKas::Draft, $request->user());
        });

        return ApiResponse::data(new KasResource($kas->load(self::RELASI)), 201);
    }

    public function show(KasTransaksi $kas): JsonResponse
    {
        return ApiResponse::data(new KasResource($kas->load(self::RELASI)));
    }

    /** Hanya draft yang boleh diubah (A-35). */
    public function update(Request $request, KasTransaksi $kas): JsonResponse
    {
        $this->pastikanDraft($kas);
        $data = $this->validasi($request, $kas);

        DB::transaction(function () use ($kas, $data, $request) {
            $sebelum = $kas->getOriginal();
            $jenis = JenisKas::from($data['jenis'] ?? $kas->jenis->value);
            if (isset($data['kategori_id']) || isset($data['jenis'])) {
                $data['kategori_id'] = $this->kategoriManual($data['kategori_id'] ?? $kas->kategori_id, $jenis)->id;
            }
            if ($request->hasFile('lampiran')) {
                $this->hapusLampiran($kas);
                $data['lampiran_path'] = $this->simpanLampiran($request->file('lampiran'));
            }
            unset($data['lampiran']);

            $kas->fill($data)->save();
            AuditLogger::catatPerubahan('kas.ubah', $kas, $sebelum);
        });

        return ApiResponse::data(new KasResource($kas->load(self::RELASI)));
    }

    /** Draft boleh dihapus; transaksi terverifikasi tidak pernah (K-20, juga dijaga trigger). */
    public function destroy(KasTransaksi $kas): JsonResponse
    {
        $this->pastikanDraft($kas);
        DB::transaction(function () use ($kas) {
            $kas->delete();
            AuditLogger::catat('kas.hapus_draft', $kas, $kas->only(['nomor', 'nominal', 'keterangan']));
        });
        $this->hapusLampiran($kas);

        return ApiResponse::kosong();
    }

    public function verifikasi(Request $request, KasTransaksi $kas, UbahStatusKasAction $aksi): JsonResponse
    {
        return ApiResponse::data(new KasResource($aksi->verifikasi($kas, $request->user())->load(self::RELASI)));
    }

    public function batalkan(Request $request, KasTransaksi $kas, UbahStatusKasAction $aksi): JsonResponse
    {
        $data = $request->validate(['alasan' => ['required', 'string', 'max:255']]);

        return ApiResponse::data(new KasResource($aksi->batalkan($kas, $data['alasan'], $request->user())->load(self::RELASI)));
    }

    public function balik(Request $request, KasTransaksi $kas, UbahStatusKasAction $aksi): JsonResponse
    {
        $data = $request->validate(['alasan' => ['required', 'string', 'max:200']]);

        return ApiResponse::data(new KasResource($aksi->balik($kas, $data['alasan'], $request->user())->load(self::RELASI)), 201);
    }

    /** Lampiran disajikan lewat controller (bukan URL publik) agar akses tetap diperiksa (R-27). */
    public function lampiran(KasTransaksi $kas): StreamedResponse
    {
        if ($kas->lampiran_path === null || ! Storage::disk(self::DISK)->exists($kas->lampiran_path)) {
            throw new AturanBisnisException('TIDAK_DITEMUKAN', 'Lampiran tidak ditemukan.', 404);
        }

        return Storage::disk(self::DISK)->download($kas->lampiran_path, $kas->nomor.'.'.pathinfo($kas->lampiran_path, PATHINFO_EXTENSION));
    }

    /** @return array<string, mixed> */
    private function validasi(Request $request, ?KasTransaksi $kas): array
    {
        $wajib = $kas === null ? 'required' : 'sometimes';

        return $request->validate([
            // Buku hanya bisa dipilih saat membuat draft (K-38).
            'buku' => [$kas === null ? 'sometimes' : 'prohibited', Rule::enum(BukuKas::class)],
            'tanggal' => [$wajib, 'date_format:Y-m-d'],
            'jenis' => [$wajib, Rule::enum(JenisKas::class)],
            'kategori_id' => [$wajib, 'uuid'],
            'nominal' => [$wajib, 'integer', 'min:1', 'max:1000000000'],
            'keterangan' => [$wajib, 'string', 'max:500'],
            'lampiran' => ['sometimes', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ]);
    }

    /** Kategori manual: harus ada, aktif, cocok jenisnya, dan bukan kategori sistem. */
    private function kategoriManual(string $id, JenisKas $jenis): KategoriKas
    {
        $kategori = KategoriKas::query()->find($id);

        $galat = match (true) {
            $kategori === null => 'Kategori tidak ditemukan.',
            $kategori->sistem() => 'Kategori sistem tidak dapat dipakai untuk transaksi manual.',
            ! $kategori->aktif => 'Kategori sudah nonaktif.',
            $kategori->jenis !== $jenis => "Kategori {$kategori->nama} bukan untuk kas {$jenis->value}.",
            default => null,
        };
        if ($galat !== null) {
            throw new AturanBisnisException('VALIDASI_GAGAL', 'Data yang dikirim tidak valid.', 422, ['kategori_id' => [$galat]]);
        }

        return $kategori;
    }

    private function pastikanDraft(KasTransaksi $kas): void
    {
        if ($kas->status !== StatusKas::Draft) {
            throw new AturanBisnisException('KAS_BUKAN_DRAFT', "Transaksi {$kas->nomor} berstatus {$kas->status->value}; hanya draft yang dapat diubah atau dihapus.");
        }
    }

    private function simpanLampiran(?UploadedFile $berkas): ?string
    {
        if ($berkas === null) {
            return null;
        }

        // Nama acak, disimpan di luar web root (R-27).
        return $berkas->storeAs('kas', Str::uuid7().'.'.strtolower($berkas->guessExtension() ?? $berkas->getClientOriginalExtension()), self::DISK);
    }

    private function hapusLampiran(KasTransaksi $kas): void
    {
        if ($kas->lampiran_path !== null) {
            Storage::disk(self::DISK)->delete($kas->lampiran_path);
        }
    }
}
