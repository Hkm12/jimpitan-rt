<?php

namespace App\Modules\Pengguna\Models;

use App\Core\Models\SimpanWaktuUtc;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Laravel\Sanctum\PersonalAccessToken;

/**
 * HP petugas yang terdaftar. Satu perangkat aktif = satu token Sanctum (A-61, A-63).
 */
class Perangkat extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'perangkat';

    protected $attributes = ['platform' => 'android'];

    protected $fillable = [
        'user_id', 'device_id', 'nama_perangkat', 'platform', 'versi_aplikasi', 'token_id',
        'terakhir_sync_at', 'terakhir_dilihat_at', 'dicabut_at', 'dicabut_oleh',
        'fcm_token', 'fcm_token_at',
    ];

    protected function casts(): array
    {
        return [
            'terakhir_sync_at' => 'datetime',
            'terakhir_dilihat_at' => 'datetime',
            'dicabut_at' => 'datetime',
            'fcm_token_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /** @param Builder<Perangkat> $query */
    public function scopeAktif(Builder $query): void
    {
        $query->whereNull('dicabut_at');
    }

    /** Mencabut perangkat: hapus token & tandai dicabut. */
    public function cabut(?User $oleh = null): void
    {
        if ($this->token_id !== null) {
            PersonalAccessToken::query()->whereKey($this->token_id)->delete();
        }

        $this->forceFill([
            'token_id' => null,
            'dicabut_at' => now(),
            'dicabut_oleh' => $oleh?->getKey(),
        ])->save();
    }
}
