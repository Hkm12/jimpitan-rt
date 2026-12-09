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
            // Ketua zona permanen (2026-12-09); relasi dimuat controller bila tersedia.
            'ketua' => $this->ketua === null ? null : [
                'id' => $this->ketua->id,
                'kode_petugas' => $this->ketua->kode_petugas,
                'nama' => $this->ketua->user?->nama,
            ],
            'jumlah_rumah' => $this->whenCounted('rumah'),
        ];
    }
}
