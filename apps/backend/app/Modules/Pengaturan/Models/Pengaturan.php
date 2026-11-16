<?php

namespace App\Modules\Pengaturan\Models;

use App\Core\Models\SimpanWaktuUtc;
use Illuminate\Database\Eloquent\Model;

/** Pengaturan aplikasi key-value (nilai JSON). */
class Pengaturan extends Model
{
    use SimpanWaktuUtc;

    public const CREATED_AT = null;

    protected $table = 'pengaturan';

    protected $primaryKey = 'kunci';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['kunci', 'nilai', 'keterangan', 'diubah_oleh'];

    protected function casts(): array
    {
        return ['nilai' => 'json'];
    }
}
