<?php

namespace App\Modules\Kas\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Kas\Enums\JenisKas;
use App\Modules\Kas\Http\Resources\KategoriKasResource;
use App\Modules\Kas\Models\KategoriKas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** WA-11: Kategori kas. Kategori sistem tidak dapat diubah/dihapus. */
class KategoriKasController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $kategori = KategoriKas::query()->withCount('transaksi')
            ->when($request->query('jenis'), fn ($q, $v) => $q->where('jenis', $v))
            ->when($request->has('aktif'), fn ($q) => $q->where('aktif', $request->boolean('aktif')))
            ->orderBy('jenis')->orderByRaw('kode_sistem IS NULL')->orderBy('nama')->get();

        return ApiResponse::data(KategoriKasResource::collection($kategori));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:60', Rule::unique('kategori_kas')->where('jenis', $request->input('jenis'))],
            'jenis' => ['required', Rule::enum(JenisKas::class)],
        ]);
        $kategori = KategoriKas::create($data);
        AuditLogger::catat('kategori_kas.buat', $kategori, null, $data);

        return ApiResponse::data(new KategoriKasResource($kategori), 201);
    }

    public function update(Request $request, KategoriKas $kategori): JsonResponse
    {
        $this->pastikanBukanSistem($kategori);
        $data = $request->validate([
            'nama' => ['sometimes', 'string', 'max:60', Rule::unique('kategori_kas')->where('jenis', $kategori->jenis->value)->ignore($kategori->id)],
            'aktif' => ['sometimes', 'boolean'],
        ]);

        $sebelum = $kategori->getOriginal();
        $kategori->fill($data)->save();
        AuditLogger::catatPerubahan('kategori_kas.ubah', $kategori, $sebelum);

        return ApiResponse::data(new KategoriKasResource($kategori));
    }

    public function destroy(KategoriKas $kategori): JsonResponse
    {
        $this->pastikanBukanSistem($kategori);
        if ($kategori->transaksi()->exists()) {
            throw new AturanBisnisException('KATEGORI_DIPAKAI', 'Kategori sudah dipakai transaksi. Nonaktifkan saja.');
        }

        $kategori->delete();
        AuditLogger::catat('kategori_kas.hapus', $kategori, ['nama' => $kategori->nama]);

        return ApiResponse::kosong();
    }

    private function pastikanBukanSistem(KategoriKas $kategori): void
    {
        if ($kategori->sistem()) {
            throw new AturanBisnisException('KATEGORI_SISTEM', 'Kategori sistem tidak dapat diubah atau dihapus.');
        }
    }
}
