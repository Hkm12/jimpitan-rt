<?php

namespace App\Modules\Jadwal\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Jadwal\Enums\StatusJadwal;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * Rencana tugas petugas pada satu tanggal (A-13). Setiap jadwal punya tepat satu tugas (A-14).
 *
 * @property Carbon $tanggal_tugas
 * @property StatusJadwal $status
 */
class JadwalPetugas extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'jadwal_petugas';

    protected $attributes = ['status' => 'terjadwal'];

    protected $fillable = [
        'periode_id', 'petugas_id', 'tanggal_tugas', 'jam_mulai', 'jam_selesai', 'zona_id', 'status', 'catatan', 'dibuat_oleh',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_tugas' => 'date',
            'status' => StatusJadwal::class,
        ];
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeJimpitan::class, 'periode_id');
    }

    public function petugas(): BelongsTo
    {
        return $this->belongsTo(Petugas::class)->withTrashed();
    }

    public function zona(): BelongsTo
    {
        return $this->belongsTo(Zona::class)->withTrashed();
    }

    public function tugas(): HasOne
    {
        return $this->hasOne(TugasPetugas::class, 'jadwal_id');
    }

    public function absensi(): HasOne
    {
        return $this->hasOne(AbsensiPetugas::class, 'jadwal_id');
    }
}
