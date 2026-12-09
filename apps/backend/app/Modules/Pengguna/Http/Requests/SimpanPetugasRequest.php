<?php

namespace App\Modules\Pengguna\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class SimpanPetugasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        foreach (['username', 'email'] as $kolom) {
            if ($this->filled($kolom)) {
                $this->merge([$kolom => mb_strtolower(trim((string) $this->input($kolom)))]);
            }
        }
        if ($this->filled('kode_petugas')) {
            $this->merge(['kode_petugas' => mb_strtoupper(trim((string) $this->input('kode_petugas')))]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $petugas = $this->route('petugas');
        $baru = $petugas === null;

        return [
            'nama' => [$baru ? 'required' : 'sometimes', 'string', 'max:100'],
            'username' => [$baru ? 'required' : 'prohibited', 'string', 'min:3', 'max:50', 'regex:/^[a-z0-9._-]+$/',
                Rule::unique('users', 'username')->whereNull('deleted_at')],
            'email' => ['sometimes', 'nullable', 'email', 'max:150',
                Rule::unique('users', 'email')->whereNull('deleted_at')->ignore($petugas?->user_id)],
            'password' => [$baru ? 'required' : 'prohibited', 'string', Password::defaults()],
            'kode_petugas' => ['sometimes', 'nullable', 'string', 'max:20',
                Rule::unique('petugas', 'kode_petugas')->ignore($petugas?->id)],
            'no_hp' => ['sometimes', 'nullable', 'string', 'max:20', 'regex:/^[0-9+\-\s]+$/'],
            'rumah_id' => ['sometimes', 'nullable', 'uuid', Rule::exists('rumah', 'id')->whereNull('deleted_at')],
            // Kunci Zona Permanen (2026-12-09): admin boleh memindah zona penempatan akun.
            'zona_id' => ['sometimes', 'nullable', 'uuid', Rule::exists('zona', 'id')->whereNull('deleted_at')],
            'catatan' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'aktif' => [$baru ? 'prohibited' : 'sometimes', 'boolean'],
        ];
    }
}
