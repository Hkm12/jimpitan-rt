<?php

namespace App\Modules\Pengguna\Enums;

/** Peran pengguna (K-02). */
enum Peran: string
{
    case SuperAdmin = 'super_admin';
    case Petugas = 'petugas';

    public function label(): string
    {
        return match ($this) {
            self::SuperAdmin => 'Super Admin',
            self::Petugas => 'Petugas',
        };
    }
}
