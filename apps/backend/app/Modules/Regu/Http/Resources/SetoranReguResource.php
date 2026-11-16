<?php

namespace App\Modules\Regu\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Regu\Models\SetoranRegu;
use App\Modules\Verifikasi\Models\VerifikasiTugas;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SetoranRegu */
class SetoranReguResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'periode' => $this->whenLoaded('periode', fn () => ['id' => $this->periode->id, 'kode' => $this->periode->kode]),
            'tanggal_tugas' => WaktuServer::tanggal($this->tanggal_tugas),
            'regu' => $this->zona?->nama ?? 'Tanpa zona',
            'zona_id' => $this->zona_id,
            'jumlah_tugas' => $this->jumlah_tugas,
            'total_tercatat' => $this->total_tercatat,
            'uang_diterima_admin' => $this->uang_diterima_admin,
            'selisih' => $this->selisih,
            'catatan' => $this->catatan,
            'admin' => $this->whenLoaded('admin', fn () => $this->admin?->nama),
            'kas' => $this->whenLoaded('kas', fn () => $this->kas === null ? null : ['id' => $this->kas->id, 'nomor' => $this->kas->nomor, 'nominal' => $this->kas->nominal]),
            'tugas' => $this->whenLoaded('verifikasi', fn () => $this->verifikasi->map(fn (VerifikasiTugas $v) => [
                'tugas_id' => $v->tugas_id,
                'petugas' => $v->relationLoaded('tugas') ? [
                    'kode_petugas' => $v->tugas->petugas->kode_petugas,
                    'nama' => $v->tugas->petugas->user->nama,
                ] : null,
                'total_tercatat' => $v->total_tercatat,
                'uang_diserahkan' => $v->uang_diserahkan,
            ])->values()),
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
