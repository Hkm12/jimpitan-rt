<?php

namespace App\Modules\Kas\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Kas\Enums\BukuKas;
use App\Modules\Kas\Enums\JenisKas;
use App\Modules\Kas\Enums\StatusKas;
use App\Modules\Kas\Enums\SumberKas;
use App\Modules\Pengguna\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Transaksi buku kas RT. Terverifikasi = final (dilindungi trigger, K-20).
 *
 * @property JenisKas $jenis
 * @property StatusKas $status
 * @property SumberKas $sumber
 * @property int $nominal
 */
class KasTransaksi extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'kas_transaksi';

    protected $attributes = ['status' => 'draft', 'buku' => 'kas_rt'];

    protected $fillable = [
        'nomor', 'buku', 'tanggal', 'jenis', 'kategori_id', 'nominal', 'keterangan', 'sumber', 'tugas_id', 'setoran_id', 'membalik_transaksi_id',
        'status', 'lampiran_path', 'dibuat_oleh', 'diverifikasi_oleh', 'diverifikasi_at', 'dibatalkan_oleh', 'dibatalkan_at', 'alasan_batal',
    ];

    protected function casts(): array
    {
        return [
            'tanggal' => 'date',
            'jenis' => JenisKas::class,
            'buku' => BukuKas::class,
            'status' => StatusKas::class,
            'sumber' => SumberKas::class,
            'nominal' => 'integer',
            'diverifikasi_at' => 'datetime',
            'dibatalkan_at' => 'datetime',
        ];
    }

    public function kategori(): BelongsTo
    {
        return $this->belongsTo(KategoriKas::class, 'kategori_id');
    }

    public function tugas(): BelongsTo
    {
        return $this->belongsTo(TugasPetugas::class, 'tugas_id');
    }

    public function transaksiAsal(): BelongsTo
    {
        return $this->belongsTo(self::class, 'membalik_transaksi_id');
    }

    public function pembalik(): HasOne
    {
        return $this->hasOne(self::class, 'membalik_transaksi_id');
    }

    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dibuat_oleh')->withTrashed();
    }

    public function pemverifikasi(): BelongsTo
    {
        return $this->belongsTo(User::class, 'diverifikasi_oleh')->withTrashed();
    }
}
