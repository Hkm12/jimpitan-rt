<?php

namespace App\Modules\Jimpitan\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Representasi pencatatan milik petugas untuk aplikasi Android. @mixin PencatatanJimpitan */
class PencatatanMobileResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'periode_id' => $this->periode_id,
            'rumah_id' => $this->rumah_id,
            'tugas_id' => $this->tugas_id,
            'milik_saya' => true,
            'nominal_tagihan' => $this->nominal_tagihan,
            'nominal_diterima' => $this->nominal_diterima,
            'status' => $this->status->value,
            'metode_input' => $this->metode_input->value,
            'catatan' => $this->catatan,
            'dicatat_at_perangkat' => WaktuServer::iso($this->dicatat_at_perangkat),
            'versi' => $this->versi,
            'status_data' => $this->status_data->value,
            'dibatalkan_via' => $this->dibatalkan_via,
            'alasan_batal' => $this->alasan_batal,
        ];
    }
}
