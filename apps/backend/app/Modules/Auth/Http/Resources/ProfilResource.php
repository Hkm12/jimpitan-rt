<?php

namespace App\Modules\Auth\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Pengguna\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class ProfilResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nama' => $this->nama,
            'username' => $this->username,
            'email' => $this->email,
            'peran' => $this->peran->value,
            'wajib_ganti_password' => $this->wajib_ganti_password,
            'login_terakhir_at' => WaktuServer::iso($this->login_terakhir_at),
            'petugas' => $this->when($this->isPetugas(), function () {
                if ($this->petugas === null) {
                    return null;
                }
                // Kunci Zona Permanen (2026-12-09): zona penempatan + zona yang dipimpin.
                $this->petugas->loadMissing(['zona', 'zonaDipimpin']);

                return [
                    'id' => $this->petugas->id,
                    'kode_petugas' => $this->petugas->kode_petugas,
                    'no_hp' => $this->petugas->no_hp,
                    'zona' => $this->petugas->zona === null ? null : [
                        'id' => $this->petugas->zona->id,
                        'nama' => $this->petugas->zona->nama,
                    ],
                    'ketua_zona' => $this->petugas->zonaDipimpin === null ? null : [
                        'id' => $this->petugas->zonaDipimpin->id,
                        'nama' => $this->petugas->zonaDipimpin->nama,
                    ],
                ];
            }),
        ];
    }
}
