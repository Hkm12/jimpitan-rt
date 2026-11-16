<?php

namespace App\Modules\Sinkronisasi\Models;

use App\Core\Models\SimpanWaktuUtc;
use Illuminate\Database\Eloquent\Model;

/** Log batch push dari perangkat (penelusuran). */
class SyncBatch extends Model
{
    use SimpanWaktuUtc;

    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $table = 'sync_batch';

    protected $fillable = [
        'id', 'perangkat_id', 'user_id', 'jumlah_item', 'jumlah_diterima', 'jumlah_duplikat',
        'jumlah_konflik', 'jumlah_ditolak', 'jumlah_tunda', 'ringkasan', 'diterima_at',
    ];

    protected function casts(): array
    {
        return ['ringkasan' => 'array', 'diterima_at' => 'datetime'];
    }
}
