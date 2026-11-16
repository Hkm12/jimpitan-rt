<?php

namespace App\Modules\Jadwal\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Jadwal\Enums\StatusTugas;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Pelaksanaan jadwal: wadah pencatatan, penyerahan uang, dan verifikasi (A-14, A-31).
 *
 * @property StatusTugas $status
 */
class TugasPetugas extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'tugas_petugas';

    protected $attributes = ['status' => 'berlangsung'];

    protected $fillable = [
        'jadwal_id', 'periode_id', 'petugas_id', 'status', 'jumlah_rumah', 'total_tercatat',
        'uang_diserahkan', 'diserahkan_at', 'catatan_petugas',
    ];

    protected function casts(): array
    {
        return [
            'status' => StatusTugas::class,
            'jumlah_rumah' => 'integer',
            'total_tercatat' => 'integer',
            'uang_diserahkan' => 'integer',
            'diserahkan_at' => 'datetime',
        ];
    }

    public function jadwal(): BelongsTo
    {
        return $this->belongsTo(JadwalPetugas::class, 'jadwal_id');
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeJimpitan::class, 'periode_id');
    }

    public function petugas(): BelongsTo
    {
        return $this->belongsTo(Petugas::class)->withTrashed();
    }

    public function pencatatan(): HasMany
    {
        return $this->hasMany(PencatatanJimpitan::class, 'tugas_id');
    }
}
