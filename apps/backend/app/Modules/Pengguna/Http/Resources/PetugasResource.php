<?php

namespace App\Modules\Pengguna\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Pengguna\Models\Petugas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Petugas */
class PetugasResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'kode_petugas' => $this->kode_petugas,
            'nama' => $this->user->nama,
            'username' => $this->user->username,
            'email' => $this->user->email,
            'aktif' => $this->user->aktif,
            'wajib_ganti_password' => $this->user->wajib_ganti_password,
            'no_hp' => $this->no_hp,
            'rumah' => $this->rumah === null ? null : [
                'id' => $this->rumah->id,
                'kode_rumah' => $this->rumah->kode_rumah,
            ],
            // Kunci Zona Permanen (2026-12-09): zona penempatan + zona yang dipimpin.
            'zona' => $this->zona === null ? null : [
                'id' => $this->zona->id,
                'nama' => $this->zona->nama,
            ],
            'ketua_zona' => $this->zonaDipimpin === null ? null : [
                'id' => $this->zonaDipimpin->id,
                'nama' => $this->zonaDipimpin->nama,
            ],
            'catatan' => $this->catatan,
            'login_terakhir_at' => WaktuServer::iso($this->user->login_terakhir_at),
            'perangkat' => PerangkatResource::collection($this->whenLoaded('perangkatAktif')),
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
