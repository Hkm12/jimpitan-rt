<?php

namespace App\Modules\Pengguna\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class SimpanSuperAdminRequest extends FormRequest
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
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $id = $this->route('pengguna')?->id;
        $baru = $id === null;

        return [
            'nama' => [$baru ? 'required' : 'sometimes', 'string', 'max:100'],
            'username' => [$baru ? 'required' : 'prohibited', 'string', 'min:3', 'max:50', 'regex:/^[a-z0-9._-]+$/',
                Rule::unique('users', 'username')->whereNull('deleted_at')],
            'email' => ['sometimes', 'nullable', 'email', 'max:150',
                Rule::unique('users', 'email')->whereNull('deleted_at')->ignore($id)],
            'password' => [$baru ? 'required' : 'prohibited', 'string', Password::defaults()],
            'aktif' => ['sometimes', 'boolean'],
        ];
    }
}
