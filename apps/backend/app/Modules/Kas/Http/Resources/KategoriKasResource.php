<?php

namespace App\Modules\Kas\Http\Resources;

use App\Modules\Kas\Models\KategoriKas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin KategoriKas */
class KategoriKasResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nama' => $this->nama,
            'jenis' => $this->jenis->value,
            'kode_sistem' => $this->kode_sistem,
            'sistem' => $this->sistem(),
            'aktif' => $this->aktif,
            'jumlah_transaksi' => $this->whenCounted('transaksi'),
        ];
    }
}
