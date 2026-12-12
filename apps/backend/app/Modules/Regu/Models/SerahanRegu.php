<?php

namespace App\Modules\Regu\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Periode\Models\PeriodeJimpitan;
use App\Modules\Rumah\Models\Zona;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Penyerahan bersama satu regu (desain 2026-12-08): satu anggota menekan "Serahkan Regu"
 * setelah semua rumah selesai ditarik; seluruh tugas anggota menjadi "diserahkan" sekaligus.
 * Foto opsional adalah dokumentasi kegiatan (bukan bukti kehadiran).
 */
class SerahanRegu extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'serahan_regu';

    public $timestamps = false;

    protected $fillable = [
        'periode_id', 'tanggal_tugas', 'zona_id', 'diserahkan_oleh', 'jumlah_tugas', 'total_tercatat', 'foto_path',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_tugas' => 'date',
            'jumlah_tugas' => 'integer',
            'total_tercatat' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeJimpitan::class, 'periode_id');
    }

    public function zona(): BelongsTo
    {
        return $this->belongsTo(Zona::class)->withTrashed();
    }

    public function penekan(): BelongsTo
    {
        return $this->belongsTo(Petugas::class, 'diserahkan_oleh')->withTrashed();
    }
}
