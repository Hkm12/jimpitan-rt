<?php

namespace App\Modules\Rumah\Http\Requests;

use App\Modules\Rumah\Enums\StatusHunian;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SimpanRumahRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->filled('kode_rumah')) {
            $this->merge(['kode_rumah' => mb_strtoupper(trim((string) $this->input('kode_rumah')))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $rumah = $this->route('rumah');
        $wajib = $rumah === null ? 'required' : 'sometimes';

        return [
            'kode_rumah' => [$wajib, 'string', 'max:20', 'regex:/^[A-Z0-9.\/-]+$/',
                Rule::unique('rumah', 'kode_rumah')->whereNull('deleted_at')->ignore($rumah?->id)],
            'zona_id' => ['sometimes', 'nullable', 'uuid', Rule::exists('zona', 'id')->whereNull('deleted_at')],
            'alamat' => [$wajib, 'string', 'max:255'],
            'nomor_rumah' => ['sometimes', 'nullable', 'string', 'max:20'],
            'nama_kepala_keluarga' => ['sometimes', 'nullable', 'string', 'max:100'],
            'no_hp' => ['sometimes', 'nullable', 'string', 'max:20', 'regex:/^[0-9+\-\s]+$/'],
            'nominal_default' => ['sometimes', 'integer', 'min:0', 'max:10000000'],
            'status_hunian' => ['sometimes', Rule::enum(StatusHunian::class)],
            'catatan' => ['sometimes', 'nullable', 'string', 'max:1000'],
            // Keterangan perubahan nominal, disimpan di riwayat_nominal_rumah.
            'alasan_perubahan_nominal' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
