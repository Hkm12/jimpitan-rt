<?php

namespace App\Modules\Periode\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Periode\Enums\StatusPeriode;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Periode jimpitan mingguan, Senin–Minggu WIB (A-10).
 *
 * @property string $kode
 * @property Carbon $tanggal_mulai
 * @property Carbon $tanggal_selesai
 * @property StatusPeriode $status
 */
class PeriodeJimpitan extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'periode_jimpitan';

    protected $attributes = ['status' => 'dibuka'];

    protected $fillable = ['kode', 'tanggal_mulai', 'tanggal_selesai', 'status', 'ditutup_oleh', 'ditutup_at'];

    protected function casts(): array
    {
        return [
            'tanggal_mulai' => 'date',
            'tanggal_selesai' => 'date',
            'status' => StatusPeriode::class,
            'ditutup_at' => 'datetime',
        ];
    }

    public function tugas(): HasMany
    {
        return $this->hasMany(TugasPetugas::class, 'periode_id');
    }

    public function dibuka(): bool
    {
        return $this->status === StatusPeriode::Dibuka;
    }

    /** Apakah tanggal (Y-m-d, WIB) berada di dalam periode ini. */
    public function memuatTanggal(string $tanggal): bool
    {
        return $tanggal >= $this->tanggal_mulai->toDateString() && $tanggal <= $this->tanggal_selesai->toDateString();
    }
}
