<?php

namespace App\Core\Audit;

use App\Modules\Audit\Models\AuditLog;
use App\Modules\Pengguna\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;

/**
 * Pencatat audit log (append-only). Dipanggil dari Action/Controller untuk setiap aksi penting
 * (daftar aksi: docs/04-keamanan-risiko.md §3.3).
 */
final class AuditLogger
{
    /** Kolom yang tidak boleh masuk audit log. */
    private const KOLOM_RAHASIA = ['password', 'remember_token', 'token'];

    /**
     * @param  array<string, mixed>|null  $lama
     * @param  array<string, mixed>|null  $baru
     */
    public static function catat(
        string $aksi,
        Model|string|null $entitas = null,
        ?array $lama = null,
        ?array $baru = null,
        ?User $pelaku = null,
        ?string $entitasId = null,
    ): AuditLog {
        $request = request();
        $pelaku ??= $request?->user();

        if ($entitas instanceof Model) {
            $entitasId ??= (string) $entitas->getKey();
            $entitas = $entitas->getTable();
        }

        return AuditLog::create([
            'user_id' => $pelaku?->getKey(),
            'aksi' => $aksi,
            'entitas' => $entitas,
            'entitas_id' => $entitasId,
            'data_lama' => self::bersihkan($lama),
            'data_baru' => self::bersihkan($baru),
            'ip' => $request?->ip(),
            'user_agent' => $request ? mb_substr((string) $request->userAgent(), 0, 500) : null,
        ]);
    }

    /**
     * Mencatat perubahan model: hanya kolom yang berubah. Panggil SETELAH save(), dengan
     * $sebelum = $model->getOriginal() yang diambil SEBELUM perubahan.
     *
     * @param  array<string, mixed>  $sebelum
     */
    public static function catatPerubahan(string $aksi, Model $model, array $sebelum): ?AuditLog
    {
        $berubah = Arr::except($model->getChanges(), ['updated_at']);
        if ($berubah === []) {
            return null;
        }

        return self::catat($aksi, $model, array_intersect_key($sebelum, $berubah), $berubah);
    }

    /**
     * @param  array<string, mixed>|null  $data
     * @return array<string, mixed>|null
     */
    private static function bersihkan(?array $data): ?array
    {
        if ($data === null) {
            return null;
        }

        $data = Arr::except($data, self::KOLOM_RAHASIA);

        return array_map(
            fn ($nilai) => $nilai instanceof \BackedEnum ? $nilai->value
                : ($nilai instanceof \DateTimeInterface ? $nilai->format(DATE_ATOM) : $nilai),
            $data,
        );
    }
}
