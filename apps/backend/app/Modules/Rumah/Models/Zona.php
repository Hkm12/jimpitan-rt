<?php

namespace App\Modules\Rumah\Models;

use App\Core\Models\SimpanWaktuUtc;
use Database\Factories\ZonaFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/** Pengelompokan rumah: blok/gang (A-06). */
class Zona extends Model
{
    /** @use HasFactory<ZonaFactory> */
    use HasFactory, HasUuids, SimpanWaktuUtc, SoftDeletes;

    protected $table = 'zona';

    protected $attributes = ['urutan' => 0];

    protected $fillable = ['nama', 'keterangan', 'urutan'];

    protected function casts(): array
    {
        return ['urutan' => 'integer'];
    }

    public function rumah(): HasMany
    {
        return $this->hasMany(Rumah::class);
    }

    protected static function newFactory(): ZonaFactory
    {
        return ZonaFactory::new();
    }
}
