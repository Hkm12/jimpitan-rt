<?php

namespace App\Modules\Jimpitan\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Enums\MetodeInput;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pencatatan jimpitan satu rumah pada satu periode. ID dibuat di perangkat.
 *
 * @property int $nominal_tagihan
 * @property int $nominal_diterima
 * @property StatusPencatatan $status
 * @property MetodeInput $metode_input
 * @property StatusData $status_data
 * @property int $versi
 */
class PencatatanJimpitan extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'pencatatan_jimpitan';

    protected $attributes = ['status_data' => 'aktif', 'versi' => 1];

    protected $fillable = [
        'id', 'periode_id', 'rumah_id', 'tugas_id', 'petugas_id', 'nominal_tagihan', 'nominal_diterima', 'status',
        'metode_input', 'qr_rumah_id', 'catatan', 'dicatat_at_perangkat', 'diterima_server_at', 'versi', 'status_data',
        'dibatalkan_oleh', 'dibatalkan_at', 'alasan_batal', 'dibatalkan_via', 'perangkat_id', 'sync_batch_id',
    ];

    protected function casts(): array
    {
        return [
            'nominal_tagihan' => 'integer',
            'nominal_diterima' => 'integer',
            'versi' => 'integer',
            'status' => StatusPencatatan::class,
            'metode_input' => MetodeInput::class,
            'status_data' => StatusData::class,
            'dicatat_at_perangkat' => 'datetime',
            'diterima_server_at' => 'datetime',
            'dibatalkan_at' => 'datetime',
        ];
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeJimpitan::class, 'periode_id');
    }

    public function rumah(): BelongsTo
    {
        return $this->belongsTo(Rumah::class)->withTrashed();
    }

    public function tugas(): BelongsTo
    {
        return $this->belongsTo(TugasPetugas::class, 'tugas_id');
    }

    public function petugas(): BelongsTo
    {
        return $this->belongsTo(Petugas::class)->withTrashed();
    }

    public function pembatal(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dibatalkan_oleh')->withTrashed();
    }
}
