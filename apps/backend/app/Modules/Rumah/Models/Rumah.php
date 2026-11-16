<?php

namespace App\Modules\Rumah\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\QrRumah\Enums\StatusQr;
use App\Modules\QrRumah\Models\QrRumah;
use App\Modules\Rumah\Enums\StatusHunian;
use Database\Factories\RumahFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Rumah warga dengan nominal jimpitan default sendiri (K-11).
 *
 * @property string $id
 * @property string $kode_rumah
 * @property int $nominal_default
 * @property StatusHunian $status_hunian
 */
class Rumah extends Model
{
    /** @use HasFactory<RumahFactory> */
    use HasFactory, HasUuids, SimpanWaktuUtc, SoftDeletes;

    protected $table = 'rumah';

    /** Default sama dengan default kolom database. */
    protected $attributes = ['status_hunian' => 'dihuni'];

    protected $fillable = [
        'kode_rumah', 'zona_id', 'alamat', 'nomor_rumah', 'nama_kepala_keluarga', 'no_hp',
        'nominal_default', 'status_hunian', 'catatan',
    ];

    protected function casts(): array
    {
        return [
            'nominal_default' => 'integer',
            'status_hunian' => StatusHunian::class,
        ];
    }

    /** Kode rumah disimpan huruf besar tanpa spasi tepi, mis. "A-01". */
    protected function kodeRumah(): Attribute
    {
        return Attribute::set(fn (string $nilai) => mb_strtoupper(trim($nilai)));
    }

    public function zona(): BelongsTo
    {
        return $this->belongsTo(Zona::class)->withTrashed();
    }

    public function qr(): HasMany
    {
        return $this->hasMany(QrRumah::class);
    }

    public function qrAktif(): HasOne
    {
        return $this->hasOne(QrRumah::class)->where('status', StatusQr::Aktif->value);
    }

    public function riwayatNominal(): HasMany
    {
        return $this->hasMany(RiwayatNominalRumah::class)->latest('created_at');
    }

    protected static function newFactory(): RumahFactory
    {
        return RumahFactory::new();
    }
}
