<?php

namespace App\Modules\QrRumah\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Pengguna\Models\User;
use App\Modules\QrRumah\Enums\StatusQr;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Token QR rumah (K-31). Isi QR = prefix + token, mis. "JRT1:Xy3...".
 *
 * @property string $token
 * @property StatusQr $status
 */
class QrRumah extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'qr_rumah';

    protected $attributes = ['versi' => 1, 'status' => 'aktif'];

    protected $fillable = [
        'rumah_id', 'token', 'versi', 'status', 'dicetak_at', 'dicabut_at', 'dicabut_oleh', 'alasan_cabut', 'dibuat_oleh',
    ];

    protected function casts(): array
    {
        return [
            'versi' => 'integer',
            'status' => StatusQr::class,
            'dicetak_at' => 'datetime',
            'dicabut_at' => 'datetime',
        ];
    }

    public function rumah(): BelongsTo
    {
        return $this->belongsTo(Rumah::class)->withTrashed();
    }

    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dibuat_oleh')->withTrashed();
    }

    public function isiQr(): string
    {
        return config('jimpitan.qr.prefix').$this->token;
    }
}
