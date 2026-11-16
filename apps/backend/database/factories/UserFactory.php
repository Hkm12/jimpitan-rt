<?php

namespace Database\Factories;

use App\Modules\Pengguna\Enums\Peran;
use App\Modules\Pengguna\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected $model = User::class;

    public const PASSWORD = 'rahasia123';

    public function definition(): array
    {
        return [
            'nama' => fake()->name(),
            'username' => fake()->unique()->userName(),
            'email' => null,
            'password' => self::PASSWORD,
            'peran' => Peran::SuperAdmin,
            'aktif' => true,
            'wajib_ganti_password' => false,
        ];
    }

    public function superAdmin(): static
    {
        return $this->state(['peran' => Peran::SuperAdmin]);
    }

    public function petugas(): static
    {
        return $this->state(['peran' => Peran::Petugas]);
    }

    public function nonaktif(): static
    {
        return $this->state(['aktif' => false]);
    }

    public function wajibGantiPassword(): static
    {
        return $this->state(['wajib_ganti_password' => true]);
    }
}
