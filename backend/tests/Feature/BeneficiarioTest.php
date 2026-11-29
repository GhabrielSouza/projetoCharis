<?php

use App\Models\Beneficiario;
use App\Models\Cidade;
use App\Models\Estado;

beforeEach(fn () => autenticar());

function dadosBeneficiario(array $extra = []): array
{
    $estado = Estado::firstOrCreate(['sigla' => 'ES'], ['nome' => 'Espírito Santo']);
    $cidade = Cidade::firstOrCreate(['nome' => 'Alegre'], ['estado_id' => $estado->id]);

    return [
        'nome' => 'Maria da Silva',
        'cpf' => '123.456.789-00',
        'sexo' => 'Feminino',
        'data_nascimento' => '1980-05-10',
        'endereco_logradouro' => 'Rua A',
        'endereco_numero' => '10',
        'endereco_bairro' => 'Centro',
        'cidade_id' => $cidade->id,
        'cep' => '29500-000',
        'limitacoes' => ['Visão', 'Locomoção'],
        ...$extra,
    ];
}

it('cadastra, lista, atualiza e exclui beneficiário', function () {
    $id = $this->postJson('/api/beneficiarios', dadosBeneficiario())
        ->assertCreated()
        ->assertJsonPath('limitacoes', ['Visão', 'Locomoção'])
        ->assertJsonPath('cidade.estado.sigla', 'ES')
        ->json('id');

    $this->getJson('/api/beneficiarios?search=Maria')->assertOk()->assertJsonCount(1);

    // limitacoes deve continuar sendo array (antes era salvo como JSON duplamente codificado)
    $this->putJson("/api/beneficiarios/{$id}", dadosBeneficiario(['nome' => 'Maria Souza', 'limitacoes' => ['Audição']]))
        ->assertOk()
        ->assertJsonPath('nome', 'Maria Souza')
        ->assertJsonPath('limitacoes', ['Audição']);

    $this->deleteJson("/api/beneficiarios/{$id}")->assertOk();
    $this->assertSoftDeleted('beneficiarios', ['id' => $id]);
});

it('valida CPF duplicado com mensagem em português', function () {
    Beneficiario::factory()->create(['cpf' => '123.456.789-00']);

    $this->postJson('/api/beneficiarios', dadosBeneficiario())
        ->assertUnprocessable()
        ->assertJsonPath('errors.cpf.0', 'O CPF informado já está cadastrado.');
});

it('alterna o status', function () {
    $b = Beneficiario::factory()->create(['status' => 'ativo']);

    $this->patchJson("/api/beneficiarios/{$b->id}/toggle-status")
        ->assertOk()
        ->assertJsonPath('status', 'inativo');
});

it('mostra o perfil com históricos', function () {
    $b = Beneficiario::factory()->create();

    $this->getJson("/api/beneficiarios/{$b->id}")
        ->assertOk()
        ->assertJsonStructure(['id', 'cidade', 'agendamentos', 'atendimentos_realizados', 'cestas_basicas_entregues', 'salas']);
});
