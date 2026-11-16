<?php

namespace App\Modules\Pengguna\Models;

use App\Core\Models\SimpanWaktuUtc;
use App\Modules\Pengguna\Enums\Peran;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

/**
 * Akun login (Super Admin / Petugas).
 *
 * @property string $id
 * @property string $nama
 * @property string $username
 * @property Peran $peran
 * @property bool $aktif
 * @property bool $wajib_ganti_password
 */
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasUuids, SimpanWaktuUtc, SoftDeletes;

    /** Default sama dengan default kolom database. */
    protected $attributes = ['aktif' => true, 'wajib_ganti_password' => true];

    protected $fillable = [
        'nama', 'username', 'email', 'password', 'peran', 'aktif', 'wajib_ganti_password', 'login_terakhir_at',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'peran' => Peran::class,
            'aktif' => 'boolean',
            'wajib_ganti_password' => 'boolean',
            'login_terakhir_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /** Username selalu disimpan huruf kecil agar login tidak peka huruf besar/kecil. */
    protected function username(): Attribute
    {
        return Attribute::set(fn (string $nilai) => mb_strtolower(trim($nilai)));
    }

    protected function email(): Attribute
    {
        return Attribute::set(fn (?string $nilai) => $nilai === null || trim($nilai) === '' ? null : mb_strtolower(trim($nilai)));
    }

    public function petugas(): HasOne
    {
        return $this->hasOne(Petugas::class);
    }

    public function perangkat(): HasMany
    {
        return $this->hasMany(Perangkat::class);
    }

    public function isSuperAdmin(): bool
    {
        return $this->peran === Peran::SuperAdmin;
    }

    public function isPetugas(): bool
    {
        return $this->peran === Peran::Petugas;
    }

    protected static function newFactory(): UserFactory
    {
        return UserFactory::new();
    }
}
