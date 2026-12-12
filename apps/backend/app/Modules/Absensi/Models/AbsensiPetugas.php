<?php

namespace App\Modules\Absensi\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Absensi\Enums\StatusAbsensi;
use App\Modules\Absensi\Enums\SumberAbsensi;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Absensi petugas per jadwal (K-30, K-32).
 *
 * @property Carbon $waktu_masuk
 * @property Carbon|null $waktu_pulang
 * @property SumberAbsensi $sumber_masuk
 * @property SumberAbsensi|null $sumber_pulang
 * @property StatusAbsensi $status
 */
class AbsensiPetugas extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'absensi_petugas';

    protected $attributes = ['sumber_masuk' => 'online', 'status' => 'masuk'];

    protected $fillable = [
        'id', 'jadwal_id', 'petugas_id', 'waktu_masuk', 'waktu_pulang', 'waktu_masuk_perangkat', 'waktu_pulang_perangkat',
        'sumber_masuk', 'sumber_pulang', 'status', 'perangkat_id', 'ditinjau_oleh', 'ditinjau_at', 'catatan',
        'konfirmasi_manual_at', 'konfirmasi_manual_oleh', 'konfirmasi_manual_catatan',
    ];

    protected function casts(): array
    {
        return [
            'waktu_masuk' => 'datetime',
            'waktu_pulang' => 'datetime',
            'waktu_masuk_perangkat' => 'datetime',
            'waktu_pulang_perangkat' => 'datetime',
            'ditinjau_at' => 'datetime',
            'konfirmasi_manual_at' => 'datetime',
            'sumber_masuk' => SumberAbsensi::class,
            'sumber_pulang' => SumberAbsensi::class,
            'status' => StatusAbsensi::class,
        ];
    }

    public function jadwal(): BelongsTo
    {
        return $this->belongsTo(JadwalPetugas::class, 'jadwal_id');
    }

    public function petugas(): BelongsTo
    {
        return $this->belongsTo(Petugas::class)->withTrashed();
    }

    public function peninjau(): BelongsTo
    {
        return $this->belongsTo(User::class, 'ditinjau_oleh')->withTrashed();
    }

    /** Admin/bendahara yang mengonfirmasi kehadiran manual (desain 2026-12-08). */
    public function pengonfirmasiManual(): BelongsTo
    {
        return $this->belongsTo(User::class, 'konfirmasi_manual_oleh')->withTrashed();
    }

    /**
     * Status dihitung dari data: perlu_tinjauan bila ada bagian offline yang belum ditinjau Admin,
     * selesai bila sudah pulang, selain itu masuk.
     */
    public function hitungUlangStatus(): void
    {
        $adaOffline = $this->sumber_masuk === SumberAbsensi::Offline || $this->sumber_pulang === SumberAbsensi::Offline;

        $this->status = match (true) {
            $adaOffline && $this->ditinjau_at === null => StatusAbsensi::PerluTinjauan,
            $this->waktu_pulang !== null => StatusAbsensi::Selesai,
            default => StatusAbsensi::Masuk,
        };
    }
}
