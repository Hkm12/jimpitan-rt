<?php

namespace Database\Factories;

use App\Modules\Pengguna\Models\Petugas;
use App\Modules\Pengguna\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Petugas>
 */
class PetugasFactory extends Factory
{
    protected $model = Petugas::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory()->petugas(),
            'kode_petugas' => 'P'.fake()->unique()->numerify('9###'),
            'no_hp' => fake()->numerify('08##########'),
        ];
    }
}
