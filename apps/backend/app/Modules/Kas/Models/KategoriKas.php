<?php

namespace App\Modules\Kas\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Kas\Enums\JenisKas;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Kategori kas. Kategori dengan kode_sistem dipakai otomatis oleh sistem dan tidak boleh dihapus.
 *
 * @property JenisKas $jenis
 */
class KategoriKas extends Model
{
    use HasUuids, SimpanWaktuUtc;

    public const JIMPITAN = 'JIMPITAN';

    public const PEMBALIKAN_MASUK = 'PEMBALIKAN_MASUK';

    public const PEMBALIKAN_KELUAR = 'PEMBALIKAN_KELUAR';

    public const DENDA = 'DENDA';

    protected $table = 'kategori_kas';

    protected $attributes = ['aktif' => true];

    protected $fillable = ['nama', 'jenis', 'kode_sistem', 'aktif'];

    protected function casts(): array
    {
        return ['jenis' => JenisKas::class, 'aktif' => 'boolean'];
    }

    public function transaksi(): HasMany
    {
        return $this->hasMany(KasTransaksi::class, 'kategori_id');
    }

    public function sistem(): bool
    {
        return $this->kode_sistem !== null;
    }

    public static function sistemByKode(string $kode): self
    {
        return self::query()->where('kode_sistem', $kode)->firstOrFail();
    }
}
