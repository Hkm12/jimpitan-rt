<?php

namespace App\Modules\Rumah\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Pengguna\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Log perubahan nominal default rumah (R-09). */
class RiwayatNominalRumah extends Model
{
    use HasUuids, SimpanWaktuUtc;

    public const UPDATED_AT = null;

    protected $table = 'riwayat_nominal_rumah';

    protected $fillable = ['rumah_id', 'nominal_lama', 'nominal_baru', 'berlaku_mulai', 'alasan', 'diubah_oleh'];

    protected function casts(): array
    {
        return [
            'nominal_lama' => 'integer',
            'nominal_baru' => 'integer',
            'berlaku_mulai' => 'date',
        ];
    }

    public function pengubah(): BelongsTo
    {
        return $this->belongsTo(User::class, 'diubah_oleh')->withTrashed();
    }
}
