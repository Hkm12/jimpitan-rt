<?php

namespace App\Modules\Rumah\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Exceptions\AturanBisnisException;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Rumah\Http\Resources\ZonaResource;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** WA-03: Zona (blok/gang). */
class ZonaController extends Controller
{
    public function index(): JsonResponse
    {
        $zona = Zona::query()->with('ketua.user')->withCount('rumah')->orderBy('urutan')->orderBy('nama')->get();

        return ApiResponse::data(ZonaResource::collection($zona));
    }

    public function store(Request $request): JsonResponse
    {
        $zona = Zona::create($this->validasi($request, null));
        AuditLogger::catat('zona.buat', $zona, null, $zona->toArray());

        return ApiResponse::data(new ZonaResource($zona), 201);
    }

    public function update(Request $request, Zona $zona): JsonResponse
    {
        $sebelum = $zona->getOriginal();
        $zona->fill($this->validasi($request, $zona))->save();
        AuditLogger::catatPerubahan('zona.ubah', $zona, $sebelum);

        // Ketua zona (Kunci Zona Permanen, 2026-12-09): ditangani terpisah dari field zona
        // biasa agar perubahannya tercatat dengan aksi audit khusus 'zona.ketua'.
        if ($request->has('ketua_petugas_id')) {
            $ketuaBaru = $request->validate([
                'ketua_petugas_id' => ['nullable', 'uuid'],
            ])['ketua_petugas_id'];

            if ($ketuaBaru !== null) {
                $petugas = Petugas::query()->find($ketuaBaru);
                if ($petugas === null || $petugas->zona_id !== $zona->id) {
                    throw new AturanBisnisException(
                        'VALIDASI_GAGAL',
                        'Ketua zona harus petugas yang ada dan ditempatkan di zona ini.',
                        422,
                    );
                }
            }

            if ($ketuaBaru !== $zona->ketua_petugas_id) {
                $ketuaLama = $zona->ketua_petugas_id;
                $zona->forceFill(['ketua_petugas_id' => $ketuaBaru])->save();
                AuditLogger::catat('zona.ketua', $zona, ['ketua_petugas_id' => $ketuaLama], ['ketua_petugas_id' => $ketuaBaru]);
            }
        }

        return ApiResponse::data(new ZonaResource($zona->load('ketua.user')));
    }

    public function destroy(Zona $zona): JsonResponse
    {
        if ($zona->rumah()->exists()) {
            throw new AturanBisnisException('ZONA_MASIH_DIPAKAI', 'Zona masih dipakai oleh rumah. Pindahkan rumah terlebih dahulu.');
        }

        $zona->delete();
        AuditLogger::catat('zona.hapus', $zona, ['nama' => $zona->nama]);

        return ApiResponse::kosong();
    }

    /** @return array<string, mixed> */
    private function validasi(Request $request, ?Zona $zona): array
    {
        $wajib = $zona === null ? 'required' : 'sometimes';

        return $request->validate([
            'nama' => [$wajib, 'string', 'max:50', function (string $atribut, mixed $nilai, \Closure $gagal) use ($zona) {
                $ada = Zona::query()->whereRaw('lower(nama) = ?', [mb_strtolower(trim((string) $nilai))])
                    ->when($zona, fn ($q) => $q->whereKeyNot($zona->id))->exists();
                if ($ada) {
                    $gagal('Nama zona sudah dipakai.');
                }
            }],
            'keterangan' => ['sometimes', 'nullable', 'string', 'max:255'],
            'urutan' => ['sometimes', 'integer', 'min:0', 'max:32767'],
        ]);
    }
}
