<?php

namespace App\Modules\Pengaturan\Http\Controllers;

use App\Core\Audit\AuditLogger;
use App\Core\Http\Controllers\Controller;
use App\Core\Http\Responses\ApiResponse;
use App\Modules\Pengaturan\Models\Pengaturan;
use App\Modules\Pengaturan\Support\DaftarPengaturan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * WA-13: Pengaturan.
 * PUT menerima { "pengaturan": [ { "kunci": "rt.nama", "nilai": "RT 05 / RW 02" }, ... ] }
 */
class PengaturanController extends Controller
{
    public function index(): JsonResponse
    {
        return ApiResponse::data($this->semua());
    }

    public function update(Request $request): JsonResponse
    {
        $request->validate([
            'pengaturan' => ['required', 'array', 'min:1'],
            'pengaturan.*.kunci' => ['required', 'string', 'distinct', Rule::in(array_keys(DaftarPengaturan::definisi()))],
            'pengaturan.*' => ['array:kunci,nilai'],
        ]);

        $galat = [];
        foreach ($request->input('pengaturan') as $i => $item) {
            $v = Validator::make(['nilai' => $item['nilai'] ?? null], [
                'nilai' => DaftarPengaturan::definisi()[$item['kunci']]['aturan'],
            ]);
            if ($v->fails()) {
                $galat["pengaturan.{$i}.nilai"] = $v->errors()->get('nilai');
            }
        }
        if ($galat !== []) {
            throw ValidationException::withMessages($galat);
        }

        DB::transaction(function () use ($request) {
            foreach ($request->input('pengaturan') as $item) {
                $lama = DaftarPengaturan::ambil($item['kunci']);
                // Kolom nilai NOT NULL: teks opsional yang dikosongkan disimpan sebagai string kosong.
                $nilai = $item['nilai'] ?? (is_string(DaftarPengaturan::definisi()[$item['kunci']]['bawaan']) ? '' : null);
                if ($lama === $nilai) {
                    continue;
                }

                Pengaturan::query()->updateOrCreate(
                    ['kunci' => $item['kunci']],
                    [
                        'nilai' => $nilai,
                        'keterangan' => DaftarPengaturan::definisi()[$item['kunci']]['keterangan'],
                        'diubah_oleh' => $request->user()->id,
                    ],
                );
                AuditLogger::catat('pengaturan.ubah', 'pengaturan', ['nilai' => $lama], ['nilai' => $nilai], entitasId: $item['kunci']);
            }
        });

        return ApiResponse::data($this->semua());
    }

    /** @return array<int, array<string, mixed>> */
    private function semua(): array
    {
        return collect(DaftarPengaturan::definisi())
            ->map(fn (array $def, string $kunci) => [
                'kunci' => $kunci,
                'nilai' => DaftarPengaturan::ambil($kunci),
                'keterangan' => $def['keterangan'],
            ])
            ->values()
            ->all();
    }
}
