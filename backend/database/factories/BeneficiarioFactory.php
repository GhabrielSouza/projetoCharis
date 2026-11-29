<?php

namespace Database\Factories;

use App\Models\Cidade;
use App\Models\Estado;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Beneficiario>
 */
class BeneficiarioFactory extends Factory
{
    public function definition(): array
    {
        return [
            'nome' => fake()->name(),
            'data_nascimento' => fake()->date(max: '-10 years'),
            'sexo' => fake()->randomElement(['Masculino', 'Feminino']),
            'cpf' => fake()->unique()->numerify('###.###.###-##'),
            'telefone' => fake()->numerify('(##) #####-####'),
            'endereco_logradouro' => fake()->streetName(),
            'endereco_numero' => (string) fake()->buildingNumber(),
            'endereco_bairro' => 'Centro',
            'cidade_id' => fn () => Cidade::firstOrCreate(
                ['nome' => 'Alegre'],
                ['estado_id' => Estado::firstOrCreate(['sigla' => 'ES'], ['nome' => 'Espírito Santo'])->id],
            )->id,
            'cep' => fake()->numerify('#####-###'),
            'limitacoes' => [],
            'status' => 'ativo',
        ];
    }
}
