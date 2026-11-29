<?php

use App\Models\Agendamento;
use App\Models\AreaAtuacao;
use App\Models\Beneficiario;
use App\Models\Profissional;
use App\Models\TipoDeAtendimento;

beforeEach(fn () => autenticar());

function dadosAgendamento(): array
{
    return [
        'beneficiario_id' => Beneficiario::factory()->create()->id,
        'profissional_id' => Profissional::factory()->create()->id,
        'tipo_de_atendimento_id' => TipoDeAtendimento::firstOrCreate(['nome' => 'Individual'])->id,
        'area_atendimento_id' => AreaAtuacao::firstOrCreate(['nome_area' => 'Psicologia'])->id,
        'data_hora_agendamento' => now()->addDay()->setTime(9, 0)->toDateTimeString(),
        'hora_registro' => '09:00',
        'observacoes_agendamento' => 'Primeira consulta',
    ];
}

it('cria agendamento pendente', function () {
    $this->postJson('/api/agendamentos', dadosAgendamento())
        ->assertCreated()
        ->assertJsonPath('status_agendamento', 'pendente');

    expect(Agendamento::first()->getRawOriginal('agendamento'))->toBe('Agendado');
    $this->getJson('/api/agendamentos')->assertJsonCount(1);
});

it('confirma agendamento gerando o atendimento realizado', function () {
    $id = $this->postJson('/api/agendamentos', dadosAgendamento())->json('id');

    $this->postJson("/api/agendamentos/{$id}/confirmar")->assertOk();

    $this->assertDatabaseHas('agendamentos', ['id' => $id, 'status_agendamento' => 'realizado', 'agendamento' => 'Realizado']);
    $this->assertDatabaseHas('atendimentos_realizados', ['agendamento_origem_id' => $id]);

    // não pode confirmar duas vezes
    $this->postJson("/api/agendamentos/{$id}/confirmar")->assertUnprocessable();
    $this->getJson('/api/atendimentos')->assertJsonCount(1);
});

it('cancela agendamento', function () {
    $id = $this->postJson('/api/agendamentos', dadosAgendamento())->json('id');

    $this->patchJson("/api/agendamentos/{$id}/cancelar")->assertOk();

    $this->getJson('/api/agendamentos?status=cancelado')->assertJsonCount(1);
    $this->getJson('/api/atendimentos/resumo')->assertJsonPath('agendamentos_cancelados', 1);
});

it('gera o prontuário em PDF', function () {
    $id = $this->postJson('/api/agendamentos', dadosAgendamento())->json('id');

    $this->get("/api/agendamentos/{$id}/prontuario")
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');
});
