<?php

namespace App\Modules\Jimpitan\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Representasi pencatatan untuk Web Admin. @mixin PencatatanJimpitan */
class PencatatanResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'periode' => $this->whenLoaded('periode', fn () => ['id' => $this->periode->id, 'kode' => $this->periode->kode]),
            'rumah' => $this->whenLoaded('rumah', fn () => [
                'id' => $this->rumah->id, 'kode_rumah' => $this->rumah->kode_rumah, 'alamat' => $this->rumah->alamat,
            ]),
            'petugas' => $this->whenLoaded('petugas', fn () => [
                'id' => $this->petugas->id,
                'kode_petugas' => $this->petugas->kode_petugas,
                'nama' => $this->petugas->relationLoaded('user') ? $this->petugas->user->nama : null,
            ]),
            'tugas_id' => $this->tugas_id,
            'nominal_tagihan' => $this->nominal_tagihan,
            'nominal_diterima' => $this->nominal_diterima,
            'selisih' => $this->nominal_diterima - $this->nominal_tagihan,
            'status' => $this->status->value,
            'metode_input' => $this->metode_input->value,
            'catatan' => $this->catatan,
            'dicatat_at_perangkat' => WaktuServer::iso($this->dicatat_at_perangkat),
            'diterima_server_at' => WaktuServer::iso($this->diterima_server_at),
            'versi' => $this->versi,
            'status_data' => $this->status_data->value,
            'dibatalkan_via' => $this->dibatalkan_via,
            'dibatalkan_at' => WaktuServer::iso($this->dibatalkan_at),
            'alasan_batal' => $this->alasan_batal,
        ];
    }
}
