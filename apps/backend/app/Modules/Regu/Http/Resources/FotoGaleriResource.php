<?php

namespace App\Modules\Regu\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Regu\Models\SerahanRegu;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SerahanRegu */
class FotoGaleriResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tanggal_tugas' => WaktuServer::tanggal($this->tanggal_tugas),
            'periode' => $this->whenLoaded('periode', fn () => ['id' => $this->periode->id, 'kode' => $this->periode->kode]),
            'regu' => $this->zona?->nama ?? 'Tanpa zona',
            'zona_id' => $this->zona_id,
            'diserahkan_oleh' => $this->whenLoaded('penekan', fn () => $this->penekan === null ? null : [
                'kode_petugas' => $this->penekan->kode_petugas,
                'nama' => $this->penekan->user?->nama,
            ]),
            'jumlah_tugas' => $this->jumlah_tugas,
            'total_tercatat' => $this->total_tercatat,
            // Berkas foto tetap di disk privat; URL ini adalah rute admin terautentikasi yang sama
            // dengan penampil foto pada layar verifikasi (bukan URL publik).
            'foto_url' => route('admin.regu.serahan.foto', ['serahan' => $this->id]),
            'dibuat_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
