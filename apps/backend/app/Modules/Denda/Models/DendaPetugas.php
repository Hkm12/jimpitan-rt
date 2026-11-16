<?php

namespace App\Modules\Denda\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Denda\Enums\StatusDenda;
use App\Modules\Jadwal\Models\JadwalPetugas;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Denda petugas yang tidak hadir pada jadwalnya (K-37).
 *
 * @property StatusDenda $status
 * @property int $nominal
 */
class DendaPetugas extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'denda_petugas';

    protected $attributes = ['status' => 'belum_dibayar', 'jenis' => 'tidak_hadir'];

    protected $fillable = [
        'jadwal_id', 'petugas_id', 'periode_id', 'tanggal_tugas', 'jenis', 'nominal', 'status', 'kas_id',
        'dibayar_at', 'dibayar_dicatat_oleh', 'dibebaskan_at', 'dibebaskan_oleh', 'alasan_bebas',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_tugas' => 'date',
            'nominal' => 'integer',
            'status' => StatusDenda::class,
            'dibayar_at' => 'datetime',
            'dibebaskan_at' => 'datetime',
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

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeJimpitan::class, 'periode_id');
    }

    public function kas(): BelongsTo
    {
        return $this->belongsTo(KasTransaksi::class, 'kas_id');
    }

    public function pembebas(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dibebaskan_oleh')->withTrashed();
    }
}
