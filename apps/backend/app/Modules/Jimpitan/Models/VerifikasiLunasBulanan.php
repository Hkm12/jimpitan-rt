<?php

namespace App\Modules\Jimpitan\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Pengguna\Models\User;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pengesahan admin bahwa sebuah rumah sudah lunas jimpitan untuk satu bulan kalender.
 * Satu catatan per (rumah, tahun, bulan); status lunasnya sendiri adalah hitungan
 * (lihat PosisiBulanan) — catatan ini adalah fakta keputusan admin.
 *
 * @property int $tahun
 * @property int $bulan
 */
class VerifikasiLunasBulanan extends Model
{
    use HasUuids, SimpanWaktuUtc;

    public const UPDATED_AT = null;

    protected $table = 'verifikasi_lunas_bulanan';

    protected $fillable = ['rumah_id', 'tahun', 'bulan', 'admin_id', 'catatan'];

    protected function casts(): array
    {
        return [
            'tahun' => 'integer',
            'bulan' => 'integer',
        ];
    }

    public function rumah(): BelongsTo
    {
        return $this->belongsTo(Rumah::class)->withTrashed();
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id')->withTrashed();
    }
}
