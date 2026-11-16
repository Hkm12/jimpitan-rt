<?php

namespace App\Modules\Verifikasi\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin VerifikasiTugas */
class VerifikasiResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tugas_id' => $this->tugas_id,
            'keputusan' => $this->keputusan->value,
            'total_tercatat' => $this->total_tercatat,
            'uang_diserahkan' => $this->uang_diserahkan,
            'uang_diterima_admin' => $this->uang_diterima_admin,
            'selisih' => $this->selisih,
            'setoran_id' => $this->setoran_id,
            'catatan' => $this->catatan,
            'admin' => $this->whenLoaded('admin', fn () => $this->admin?->nama),
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
