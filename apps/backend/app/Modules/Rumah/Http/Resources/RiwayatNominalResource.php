<?php

namespace App\Modules\Rumah\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Rumah\Models\RiwayatNominalRumah;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin RiwayatNominalRumah */
class RiwayatNominalResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nominal_lama' => $this->nominal_lama,
            'nominal_baru' => $this->nominal_baru,
            'berlaku_mulai' => WaktuServer::tanggal($this->berlaku_mulai),
            'alasan' => $this->alasan,
            'diubah_oleh' => $this->pengubah?->nama,
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
