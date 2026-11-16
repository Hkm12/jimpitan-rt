<?php

namespace App\Modules\Jadwal\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Jadwal\Models\JadwalPetugas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin JadwalPetugas */
class JadwalResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'periode_id' => $this->periode_id,
            'tanggal_tugas' => WaktuServer::tanggal($this->tanggal_tugas),
            'jam_mulai' => $this->jam_mulai === null ? null : substr($this->jam_mulai, 0, 5),
            'jam_selesai' => $this->jam_selesai === null ? null : substr($this->jam_selesai, 0, 5),
            'status' => $this->status->value,
            'catatan' => $this->catatan,
            'petugas' => $this->whenLoaded('petugas', fn () => [
                'id' => $this->petugas->id,
                'kode_petugas' => $this->petugas->kode_petugas,
                'nama' => $this->petugas->relationLoaded('user') ? $this->petugas->user->nama : null,
            ]),
            'zona' => $this->whenLoaded('zona', fn () => $this->zona === null ? null : ['id' => $this->zona->id, 'nama' => $this->zona->nama]),
            'tugas' => $this->whenLoaded('tugas', fn () => $this->tugas === null ? null : ['id' => $this->tugas->id, 'status' => $this->tugas->status->value]),
            'absensi' => $this->whenLoaded('absensi', fn () => $this->absensi === null ? null : [
                'id' => $this->absensi->id,
                'status' => $this->absensi->status->value,
                'waktu_masuk' => WaktuServer::iso($this->absensi->waktu_masuk),
                'waktu_pulang' => WaktuServer::iso($this->absensi->waktu_pulang),
            ]),
        ];
    }
}
