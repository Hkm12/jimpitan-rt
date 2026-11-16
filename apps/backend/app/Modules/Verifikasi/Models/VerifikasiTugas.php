<?php

namespace App\Modules\Verifikasi\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Verifikasi\Enums\KeputusanVerifikasi;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Riwayat keputusan Admin atas tugas (bisa ditolak lalu disetujui). Kolom "selisih" dihitung database.
 *
 * @property KeputusanVerifikasi $keputusan
 */
class VerifikasiTugas extends Model
{
    use HasUuids, SimpanWaktuUtc;

    public const UPDATED_AT = null;

    protected $table = 'verifikasi_tugas';

    protected $fillable = ['tugas_id', 'admin_id', 'keputusan', 'total_tercatat', 'uang_diserahkan', 'uang_diterima_admin', 'setoran_id', 'catatan'];

    protected function casts(): array
    {
        return [
            'keputusan' => KeputusanVerifikasi::class,
            'total_tercatat' => 'integer',
            'uang_diserahkan' => 'integer',
            'uang_diterima_admin' => 'integer',
            'selisih' => 'integer',
        ];
    }

    public function tugas(): BelongsTo
    {
        return $this->belongsTo(TugasPetugas::class, 'tugas_id');
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id')->withTrashed();
    }
}
