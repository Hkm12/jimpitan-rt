<?php

namespace App\Modules\Rumah\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Pengguna\Models\Petugas;
use Database\Factories\ZonaFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/** Pengelompokan rumah: blok/gang (A-06). */
class Zona extends Model
{
    /** @use HasFactory<ZonaFactory> */
    use HasFactory, HasUuids, SimpanWaktuUtc, SoftDeletes;

    protected $table = 'zona';

    protected $attributes = ['urutan' => 0];

    protected $fillable = ['nama', 'keterangan', 'urutan', 'ketua_petugas_id'];

    protected function casts(): array
    {
        return ['urutan' => 'integer'];
    }

    public function rumah(): HasMany
    {
        return $this->hasMany(Rumah::class);
    }

    /** Ketua zona permanen zona ini (Kunci Zona Permanen, 2026-12-09). */
    public function ketua(): BelongsTo
    {
        return $this->belongsTo(Petugas::class, 'ketua_petugas_id');
    }

    protected static function newFactory(): ZonaFactory
    {
        return ZonaFactory::new();
    }
}
