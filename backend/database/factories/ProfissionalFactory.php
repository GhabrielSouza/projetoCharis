<?php

namespace Database\Factories;

use App\Models\AreaAtuacao;
use App\Models\Profissional;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Profissional>
 */
class ProfissionalFactory extends Factory
{
    public function definition(): array
    {
        return [
            'nome_completo' => fake()->name(),
            'data_nascimento' => fake()->date(max: '-20 years'),
            'sexo' => fake()->randomElement(['Masculino', 'Feminino']),
            'cpf' => fake()->unique()->numerify('###.###.###-##'),
            'telefone' => fake()->numerify('(##) #####-####'),
            'email' => fake()->safeEmail(),
            'numero_registro' => fake()->numerify('CRP ######'),
            'area_atuacao_id' => fn () => AreaAtuacao::firstOrCreate(['nome_area' => 'Psicologia'])->id,
            'perfil' => fake()->randomElement(Profissional::PERFIS),
            'status' => 'ativo',
        ];
    }
}
