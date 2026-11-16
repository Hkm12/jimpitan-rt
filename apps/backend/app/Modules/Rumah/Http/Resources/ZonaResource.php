<?php

namespace App\Modules\Rumah\Http\Resources;

use App\Modules\Rumah\Models\Zona;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Zona */
class ZonaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nama' => $this->nama,
            'keterangan' => $this->keterangan,
            'urutan' => $this->urutan,
            'jumlah_rumah' => $this->whenCounted('rumah'),
        ];
    }
}
