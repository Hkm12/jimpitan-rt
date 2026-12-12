<?php

namespace App\Modules\Jimpitan\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Pengguna\Models\User;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pemutihan tunggakan jimpitan bulanan oleh admin/bendahara (keputusan Ilham
 * 2026-12-12): kekurangan satu bulan rumah dihapus sebagian/seluruhnya dengan
 * alasan tercatat. Bukan uang tunai — dalam hitungan PosisiBulanan pemutihan
 * mengisi bulan tsb sebatas kekurangannya, dan tidak masuk terbayar_bulan_ini.
 * Riwayat tidak dihapus agar kas tetap bisa diaudit.
 *
 * @property int $tahun
 * @property int $bulan
 * @property int $nominal
 */
class PemutihanTunggakan extends Model
{
    use HasUuids, SimpanWaktuUtc;

    protected $table = 'pemutihan_tunggakan';

    protected $fillable = ['rumah_id', 'tahun', 'bulan', 'nominal', 'alasan', 'admin_id'];

    protected function casts(): array
    {
        return [
            'tahun' => 'integer',
            'bulan' => 'integer',
            'nominal' => 'integer',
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
