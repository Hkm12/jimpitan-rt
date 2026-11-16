<?php

namespace App\Modules\Pengguna\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Pengguna\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class SuperAdminResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nama' => $this->nama,
            'username' => $this->username,
            'email' => $this->email,
            'aktif' => $this->aktif,
            'wajib_ganti_password' => $this->wajib_ganti_password,
            'login_terakhir_at' => WaktuServer::iso($this->login_terakhir_at),
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
