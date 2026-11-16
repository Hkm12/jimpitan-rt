<?php

namespace App\Modules\Pengguna\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Rumah\Models\Rumah;
use Database\Factories\PetugasFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Profil petugas (1:1 dengan users berperan petugas).
 */
class Petugas extends Model
{
    /** @use HasFactory<PetugasFactory> */
    use HasFactory, HasUuids, SimpanWaktuUtc, SoftDeletes;

    protected $table = 'petugas';

    protected $fillable = ['user_id', 'kode_petugas', 'no_hp', 'rumah_id', 'catatan'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /** Perangkat aktif milik akun petugas ini. */
    public function perangkatAktif(): HasMany
    {
        return $this->hasMany(Perangkat::class, 'user_id', 'user_id')->whereNull('dicabut_at');
    }

    public function rumah(): BelongsTo
    {
        return $this->belongsTo(Rumah::class);
    }

    protected static function newFactory(): PetugasFactory
    {
        return PetugasFactory::new();
    }
}
