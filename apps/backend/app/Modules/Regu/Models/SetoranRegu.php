<?php

namespace App\Modules\Regu\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Kas\Models\KasTransaksi;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Models\Zona;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Setoran gabungan satu regu ke bendahara (K-35). Kolom "selisih" dihitung database.
 */
class SetoranRegu extends Model
{
    use HasUuids, SimpanWaktuUtc;

    public const UPDATED_AT = null;

    protected $table = 'setoran_regu';

    protected $fillable = ['periode_id', 'tanggal_tugas', 'zona_id', 'admin_id', 'jumlah_tugas', 'total_tercatat', 'uang_diterima_admin', 'catatan'];

    protected function casts(): array
    {
        return [
            'tanggal_tugas' => 'date',
            'jumlah_tugas' => 'integer',
            'total_tercatat' => 'integer',
            'uang_diterima_admin' => 'integer',
            'selisih' => 'integer',
        ];
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeJimpitan::class, 'periode_id');
    }

    public function zona(): BelongsTo
    {
        return $this->belongsTo(Zona::class)->withTrashed();
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id')->withTrashed();
    }

    public function verifikasi(): HasMany
    {
        return $this->hasMany(VerifikasiTugas::class, 'setoran_id');
    }

    public function kas(): HasOne
    {
        return $this->hasOne(KasTransaksi::class, 'setoran_id');
    }
}
