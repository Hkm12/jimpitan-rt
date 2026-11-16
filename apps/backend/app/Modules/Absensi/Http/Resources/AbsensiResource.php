<?php

namespace App\Modules\Absensi\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Models\AbsensiPetugas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin AbsensiPetugas */
class AbsensiResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'jadwal_id' => $this->jadwal_id,
            'tanggal_tugas' => $this->whenLoaded('jadwal', fn () => WaktuServer::tanggal($this->jadwal->tanggal_tugas)),
            'petugas' => $this->whenLoaded('petugas', fn () => [
                'id' => $this->petugas->id,
                'kode_petugas' => $this->petugas->kode_petugas,
                'nama' => $this->petugas->relationLoaded('user') ? $this->petugas->user->nama : null,
            ]),
            'waktu_masuk' => WaktuServer::iso($this->waktu_masuk),
            'waktu_pulang' => WaktuServer::iso($this->waktu_pulang),
            'waktu_masuk_perangkat' => WaktuServer::iso($this->waktu_masuk_perangkat),
            'waktu_pulang_perangkat' => WaktuServer::iso($this->waktu_pulang_perangkat),
            'sumber_masuk' => $this->sumber_masuk->value,
            'sumber_pulang' => $this->sumber_pulang?->value,
            'status' => $this->status->value,
            'ditinjau_at' => WaktuServer::iso($this->ditinjau_at),
            'ditinjau_oleh' => $this->whenLoaded('peninjau', fn () => $this->peninjau?->nama),
            'catatan' => $this->catatan,
        ];
    }
}
