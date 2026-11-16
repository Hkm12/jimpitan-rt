<?php

namespace App\Modules\Rumah\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\QrRumah\Http\Resources\QrRumahResource;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Rumah */
class RumahResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'kode_rumah' => $this->kode_rumah,
            'zona' => $this->zona === null ? null : ['id' => $this->zona->id, 'nama' => $this->zona->nama],
            'alamat' => $this->alamat,
            'nomor_rumah' => $this->nomor_rumah,
            'nama_kepala_keluarga' => $this->nama_kepala_keluarga,
            'no_hp' => $this->no_hp,
            'nominal_default' => $this->nominal_default,
            'status_hunian' => $this->status_hunian->value,
            'catatan' => $this->catatan,
            'qr_aktif' => $this->whenLoaded('qrAktif', fn () => $this->qrAktif === null ? null : new QrRumahResource($this->qrAktif)),
            'created_at' => WaktuServer::iso($this->created_at),
            'updated_at' => WaktuServer::iso($this->updated_at),
        ];
    }
}
