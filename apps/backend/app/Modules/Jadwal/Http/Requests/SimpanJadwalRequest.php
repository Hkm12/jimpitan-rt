<?php

namespace App\Modules\Jadwal\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SimpanJadwalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $baru = $this->route('jadwal') === null;

        return [
            'periode_id' => [$baru ? 'required' : 'prohibited', 'uuid', Rule::exists('periode_jimpitan', 'id')],
            'petugas_id' => [$baru ? 'required' : 'prohibited', 'uuid', Rule::exists('petugas', 'id')->whereNull('deleted_at')],
            'tanggal_tugas' => [$baru ? 'required' : 'sometimes', 'date_format:Y-m-d'],
            'jam_mulai' => ['sometimes', 'nullable', 'date_format:H:i'],
            'jam_selesai' => ['sometimes', 'nullable', 'date_format:H:i'],
            'zona_id' => ['sometimes', 'nullable', 'uuid', Rule::exists('zona', 'id')->whereNull('deleted_at')],
            'catatan' => ['sometimes', 'nullable', 'string', 'max:500'],
        ];
    }
}
