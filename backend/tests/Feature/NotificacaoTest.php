<?php

use App\Events\NotificacaoAniversario;
use App\Models\Profissional;
use App\Models\User;

it('cria notificação de aniversário para todos os usuários', function () {
    $usuarios = User::factory()->count(2)->create();
    $profissional = Profissional::factory()->create(['nome_completo' => 'Ana Lima']);

    NotificacaoAniversario::dispatch($profissional);

    $this->assertDatabaseCount('notificacoes', 2);

    autenticar($usuarios[0]);

    $this->getJson('/api/notificacoes/contagem')->assertJsonPath('nao_lidas', 1);

    $id = $this->getJson('/api/notificacoes')
        ->assertOk()
        ->assertJsonPath('data.0.titulo', 'Hoje é aniversário de Ana Lima')
        ->json('data.0.id');

    $this->patchJson("/api/notificacoes/{$id}/lida")->assertOk();
    $this->getJson('/api/notificacoes/contagem')->assertJsonPath('nao_lidas', 0);
});

it('não deixa ler notificação de outro usuário', function () {
    [$dono, $outro] = User::factory()->count(2)->create();
    NotificacaoAniversario::dispatch(Profissional::factory()->create());
    $idDoDono = $dono->notificacoes()->value('id');

    autenticar($outro);

    $this->getJson("/api/notificacoes/{$idDoDono}")->assertNotFound();
});
