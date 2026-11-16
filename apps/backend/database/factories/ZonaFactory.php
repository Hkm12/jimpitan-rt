<?php

namespace Database\Factories;

use App\Modules\Rumah\Models\Zona;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Zona>
 */
class ZonaFactory extends Factory
{
    protected $model = Zona::class;

    public function definition(): array
    {
        return [
            'nama' => 'Blok '.fake()->unique()->bothify('??#'),
            'urutan' => 0,
        ];
    }
}
