<?php

namespace Database\Factories;

use App\Modules\Rumah\Enums\StatusHunian;
use App\Modules\Rumah\Models\Rumah;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Rumah>
 */
class RumahFactory extends Factory
{
    protected $model = Rumah::class;

    public function definition(): array
    {
        return [
            'kode_rumah' => fake()->unique()->bothify('?-###'),
            'alamat' => fake()->streetAddress(),
            'nama_kepala_keluarga' => fake()->name(),
            'nominal_default' => 2000,
            'status_hunian' => StatusHunian::Dihuni,
        ];
    }

    public function tidakAktif(): static
    {
        return $this->state(['status_hunian' => StatusHunian::TidakAktif]);
    }
}
