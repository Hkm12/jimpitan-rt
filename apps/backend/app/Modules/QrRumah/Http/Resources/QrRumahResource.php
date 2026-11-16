<?php

namespace App\Modules\QrRumah\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\QrRumah\Enums\StatusQr;
use App\Modules\QrRumah\Models\QrRumah;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin QrRumah */
class QrRumahResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $aktif = $this->status === StatusQr::Aktif;

        return [
            'id' => $this->id,
            'rumah_id' => $this->rumah_id,
            'versi' => $this->versi,
            'status' => $this->status->value,
            // Isi QR hanya ditampilkan untuk QR aktif (untuk dicetak).
            'isi_qr' => $aktif ? $this->isiQr() : null,
            'dicetak_at' => WaktuServer::iso($this->dicetak_at),
            'dicabut_at' => WaktuServer::iso($this->dicabut_at),
            'alasan_cabut' => $this->alasan_cabut,
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
