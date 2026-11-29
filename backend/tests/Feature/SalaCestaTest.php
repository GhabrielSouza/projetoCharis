<?php

use App\Models\Beneficiario;
use App\Models\Profissional;

beforeEach(fn () => autenticar());

it('cria sala e gerencia alunos sem duplicar', function () {
    $sala = $this->postJson('/api/salas', [
        'nome' => 'Alfabetização',
        'profissional_id' => Profissional::factory()->create()->id,
    ])->assertCreated()->json();

    $alunos = Beneficiario::factory()->count(2)->create()->pluck('id')->all();

    $this->postJson("/api/salas/{$sala['id']}/alunos", ['beneficiario_ids' => $alunos])->assertOk();
    $this->postJson("/api/salas/{$sala['id']}/alunos", ['beneficiario_ids' => [$alunos[0]]])->assertOk();

    $this->getJson("/api/salas/{$sala['id']}")->assertJsonCount(2, 'alunos');
    $this->getJson('/api/salas')->assertJsonPath('0.alunos_count', 2);

    $this->deleteJson("/api/salas/{$sala['id']}/alunos/{$alunos[0]}")->assertOk();
    $this->getJson("/api/salas/{$sala['id']}")->assertJsonCount(1, 'alunos');
});

it('registra entrega de cesta e gera relatório sem filtros', function () {
    $b = Beneficiario::factory()->create();

    $this->postJson('/api/cestas', [
        'beneficiario_id' => $b->id,
        'data_entrega' => now()->toDateString(),
        'quantidade' => 2,
    ])->assertCreated()->assertJsonPath('beneficiario.nome', $b->nome);

    $this->getJson('/api/dashboard')->assertOk()->assertJsonPath('totais.cestas', 2);

    // antes, o relatório sem filtros quebrava com "undefined index"
    $this->get('/api/relatorios/cestas')->assertOk()->assertHeader('content-type', 'application/pdf');
});

it('gera relatório anual', function () {
    $this->get('/api/relatorios/anual?ano='.now()->year)->assertOk()->assertHeader('content-type', 'application/pdf');
});
