<?php

namespace App\Modules\Absensi\Http\Resources;

use App\Core\Support\WaktuServer;
use App\Modules\Absensi\Models\AbsensiPetugas;
use App\Modules\Absensi\Support\Kehadiran;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin AbsensiPetugas */
class AbsensiResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        // Aturan kehadiran 2026-12-08: absen masuk saja tidak cukup — harus ada penarikan
        // (>= 1 rumah) atau konfirmasi manual bendahara/Admin.
        $jadwal = $this->relationLoaded('jadwal') ? $this->jadwal : null;
        $jumlahPenarikan = $jadwal === null ? null : Kehadiran::jumlahPenarikan($jadwal);

        return [
            'id' => $this->id,
            'jadwal_id' => $this->jadwal_id,
            'tanggal_tugas' => $this->whenLoaded('jadwal', fn () => WaktuServer::tanggal($this->jadwal->tanggal_tugas)),
            'petugas' => $this->whenLoaded('petugas', fn () => [
                'id' => $this->petugas->id,
                'kode_petugas' => $this->petugas->kode_petugas,
                'nama' => $this->petugas->relationLoaded('user') ? $this->petugas->user->nama : null,
            ]),
            'waktu_masuk' => WaktuServer::iso($this->waktu_masuk),
            'waktu_pulang' => WaktuServer::iso($this->waktu_pulang),
            'waktu_masuk_perangkat' => WaktuServer::iso($this->waktu_masuk_perangkat),
            'waktu_pulang_perangkat' => WaktuServer::iso($this->waktu_pulang_perangkat),
            'sumber_masuk' => $this->sumber_masuk->value,
            'sumber_pulang' => $this->sumber_pulang?->value,
            'status' => $this->status->value,
            'ditinjau_at' => WaktuServer::iso($this->ditinjau_at),
            'ditinjau_oleh' => $this->whenLoaded('peninjau', fn () => $this->peninjau?->nama),
            'catatan' => $this->catatan,
            'jumlah_penarikan' => $jumlahPenarikan,
            'dihitung_hadir' => $jadwal === null ? null : Kehadiran::terhitungHadir($jadwal, $this->resource, WaktuServer::hariIni()),
            'konfirmasi_manual' => $this->konfirmasi_manual_at === null ? null : [
                'at' => WaktuServer::iso($this->konfirmasi_manual_at),
                'oleh' => $this->whenLoaded('pengonfirmasiManual', fn () => $this->pengonfirmasiManual?->nama),
                'catatan' => $this->konfirmasi_manual_catatan,
            ],
        ];
    }
}
