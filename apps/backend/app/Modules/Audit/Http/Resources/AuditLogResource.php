<?php

namespace App\Modules\Audit\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Audit\Models\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin AuditLog */
class AuditLogResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'pelaku' => $this->pelaku === null ? null : [
                'id' => $this->pelaku->id,
                'nama' => $this->pelaku->nama,
                'peran' => $this->pelaku->peran->value,
            ],
            'aksi' => $this->aksi,
            'entitas' => $this->entitas,
            'entitas_id' => $this->entitas_id,
            'data_lama' => $this->data_lama,
            'data_baru' => $this->data_baru,
            'ip' => $this->ip,
            'user_agent' => $this->user_agent,
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
