<?php

namespace App\Modules\Pengguna\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Pengguna\Models\Perangkat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Perangkat */
class PerangkatResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'device_id' => $this->device_id,
            'nama_perangkat' => $this->nama_perangkat,
            'platform' => $this->platform,
            'versi_aplikasi' => $this->versi_aplikasi,
            'aktif' => $this->dicabut_at === null,
            'terakhir_sync_at' => WaktuServer::iso($this->terakhir_sync_at),
            'terakhir_dilihat_at' => WaktuServer::iso($this->terakhir_dilihat_at),
            'dicabut_at' => WaktuServer::iso($this->dicabut_at),
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
