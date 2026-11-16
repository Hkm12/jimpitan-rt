<?php

namespace App\Modules\Denda\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Denda\Models\DendaPetugas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DendaPetugas */
class DendaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'jadwal_id' => $this->jadwal_id,
            'periode' => $this->whenLoaded('periode', fn () => ['id' => $this->periode->id, 'kode' => $this->periode->kode]),
            'petugas' => $this->whenLoaded('petugas', fn () => [
                'id' => $this->petugas->id,
                'kode_petugas' => $this->petugas->kode_petugas,
                'nama' => $this->petugas->relationLoaded('user') ? $this->petugas->user->nama : null,
            ]),
            'zona' => $this->whenLoaded('jadwal', fn () => $this->jadwal->zona?->nama),
            'tanggal_tugas' => WaktuServer::tanggal($this->tanggal_tugas),
            'jenis' => $this->jenis,
            'nominal' => $this->nominal,
            'status' => $this->status->value,
            'kas' => $this->whenLoaded('kas', fn () => $this->kas === null ? null : ['id' => $this->kas->id, 'nomor' => $this->kas->nomor]),
            'dibayar_at' => WaktuServer::iso($this->dibayar_at),
            'dibebaskan_at' => WaktuServer::iso($this->dibebaskan_at),
            'dibebaskan_oleh' => $this->whenLoaded('pembebas', fn () => $this->pembebas?->nama),
            'alasan_bebas' => $this->alasan_bebas,
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
