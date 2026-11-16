<?php

namespace App\Modules\Periode\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Periode\Models\PeriodeJimpitan;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PeriodeJimpitan */
class PeriodeResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'kode' => $this->kode,
            'tanggal_mulai' => WaktuServer::tanggal($this->tanggal_mulai),
            'tanggal_selesai' => WaktuServer::tanggal($this->tanggal_selesai),
            'status' => $this->status->value,
            'ditutup_at' => WaktuServer::iso($this->ditutup_at),
            'ringkasan' => $this->when(array_key_exists('jumlah_tercatat', $this->resource->getAttributes()), fn () => [
                'jumlah_tercatat' => (int) $this->jumlah_tercatat,
                'total_diterima' => (int) $this->total_diterima,
                'jumlah_konflik' => (int) $this->jumlah_konflik,
            ]),
        ];
    }
}
