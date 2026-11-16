<?php

namespace App\Modules\Audit\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Pengguna\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Audit log append-only. UPDATE/DELETE ditolak oleh trigger database.
 * Tulis lewat App\Core\Audit\AuditLogger, jangan langsung.
 */
class AuditLog extends Model
{
    use SimpanWaktuUtc;

    public const UPDATED_AT = null;

    protected $table = 'audit_log';

    protected $fillable = ['user_id', 'aksi', 'entitas', 'entitas_id', 'data_lama', 'data_baru', 'ip', 'user_agent'];

    protected function casts(): array
    {
        return [
            'data_lama' => 'array',
            'data_baru' => 'array',
        ];
    }

    public function pelaku(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id')->withTrashed();
    }
}
