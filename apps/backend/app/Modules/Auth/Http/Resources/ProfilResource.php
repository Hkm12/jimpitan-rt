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
            'petugas' => $this->when($this->isPetugas(), fn () => $this->petugas === null ? null : [
                'id' => $this->petugas->id,
                'kode_petugas' => $this->petugas->kode_petugas,
                'no_hp' => $this->petugas->no_hp,
            ]),
        ];
    }
}
