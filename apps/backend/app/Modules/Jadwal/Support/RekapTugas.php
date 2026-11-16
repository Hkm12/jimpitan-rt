<?php

namespace App\Modules\Jadwal\Support;

use App\Modules\Jadwal\Models\TugasPetugas;
use App\Modules\Jimpitan\Enums\MetodeInput;
use App\Modules\Jimpitan\Enums\StatusData;
use App\Modules\Jimpitan\Enums\StatusPencatatan;
use App\Modules\Jimpitan\Models\PencatatanJimpitan;

/**
 * Rekap pencatatan sebuah tugas (AP-08). Hanya pencatatan aktif yang dihitung ke total;
 * pencatatan konflik dilaporkan terpisah.
 */
final class RekapTugas
{
    /** @return array<string, mixed> */
    public static function hitung(TugasPetugas $tugas): array
    {
        $baris = PencatatanJimpitan::query()
            ->where('tugas_id', $tugas->id)
            ->whereIn('status_data', [StatusData::Aktif->value, StatusData::Konflik->value])
            ->get(['status', 'status_data', 'metode_input', 'nominal_tagihan', 'nominal_diterima']);

        $aktif = $baris->where('status_data', StatusData::Aktif);

        $perStatus = [];
        foreach (StatusPencatatan::cases() as $status) {
            $perStatus[$status->value] = $aktif->where('status', $status)->count();
        }

        return [
            'jumlah_rumah' => $aktif->count(),
            'per_status' => $perStatus,
            'total_tagihan' => (int) $aktif->sum('nominal_tagihan'),
            'total_diterima' => (int) $aktif->sum('nominal_diterima'),
            'jumlah_input_manual' => $aktif->where('metode_input', MetodeInput::Manual)->count(),
            'jumlah_konflik' => $baris->where('status_data', StatusData::Konflik)->count(),
        ];
    }
}
