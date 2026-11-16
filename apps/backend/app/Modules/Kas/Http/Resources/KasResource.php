<?php

namespace App\Modules\Kas\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Kas\Models\KasTransaksi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin KasTransaksi */
class KasResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nomor' => $this->nomor,
            'buku' => $this->buku->value,
            'tanggal' => WaktuServer::tanggal($this->tanggal),
            'jenis' => $this->jenis->value,
            'kategori' => $this->whenLoaded('kategori', fn () => ['id' => $this->kategori->id, 'nama' => $this->kategori->nama]),
            'nominal' => $this->nominal,
            'keterangan' => $this->keterangan,
            'sumber' => $this->sumber->value,
            'tugas_id' => $this->tugas_id,
            'setoran_id' => $this->setoran_id,
            'membalik_transaksi_id' => $this->membalik_transaksi_id,
            'transaksi_asal' => $this->whenLoaded('transaksiAsal', fn () => $this->transaksiAsal === null ? null
                : ['id' => $this->transaksiAsal->id, 'nomor' => $this->transaksiAsal->nomor]),
            'dibalik_oleh' => $this->whenLoaded('pembalik', fn () => $this->pembalik === null ? null
                : ['id' => $this->pembalik->id, 'nomor' => $this->pembalik->nomor]),
            'status' => $this->status->value,
            'ada_lampiran' => $this->lampiran_path !== null,
            'dibuat_oleh' => $this->whenLoaded('pembuat', fn () => $this->pembuat?->nama),
            'diverifikasi_oleh' => $this->whenLoaded('pemverifikasi', fn () => $this->pemverifikasi?->nama),
            'diverifikasi_at' => WaktuServer::iso($this->diverifikasi_at),
            'dibatalkan_at' => WaktuServer::iso($this->dibatalkan_at),
            'alasan_batal' => $this->alasan_batal,
            'created_at' => WaktuServer::iso($this->created_at),
        ];
    }
}
