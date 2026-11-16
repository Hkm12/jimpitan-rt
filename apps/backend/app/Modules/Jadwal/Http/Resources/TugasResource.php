<?php

namespace App\Modules\Jadwal\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Models\TugasPetugas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin TugasPetugas */
class TugasResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'jadwal_id' => $this->jadwal_id,
            'periode_id' => $this->periode_id,
            'status' => $this->status->value,
            'tanggal_tugas' => $this->whenLoaded('jadwal', fn () => WaktuServer::tanggal($this->jadwal->tanggal_tugas)),
            'petugas' => $this->whenLoaded('petugas', fn () => [
                'id' => $this->petugas->id,
                'kode_petugas' => $this->petugas->kode_petugas,
                'nama' => $this->petugas->relationLoaded('user') ? $this->petugas->user->nama : null,
            ]),
            'jumlah_rumah' => $this->jumlah_rumah,
            'total_tercatat' => $this->total_tercatat,
            'uang_diserahkan' => $this->uang_diserahkan,
            'diserahkan_at' => WaktuServer::iso($this->diserahkan_at),
            'catatan_petugas' => $this->catatan_petugas,
            'updated_at' => WaktuServer::iso($this->updated_at),
        ];
    }
}
