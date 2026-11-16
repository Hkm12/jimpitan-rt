<?php

namespace App\Modules\Auth\Http\Requests;

class LoginMobileRequest extends LoginRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return parent::rules() + [
            'device_id' => ['required', 'string', 'max:100'],
            'nama_perangkat' => ['nullable', 'string', 'max:100'],
            'versi_aplikasi' => ['nullable', 'string', 'max:20'],
            'paksa' => ['sometimes', 'boolean'],
        ];
    }
}
