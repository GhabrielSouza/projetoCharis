<?php

use App\Models\Auditoria;
use App\Models\Beneficiario;
use App\Models\User;

it('registra criação, alteração e exclusão com quem fez e o antes/depois', function () {
    $user = autenticar();

    $b = Beneficiario::factory()->create(['nome' => 'Joana']);
    $b->update(['nome' => 'Joana Lima']);
    $b->delete();

    $eventos = Auditoria::where('auditable_type', Beneficiario::class)->orderBy('id')->get();

    expect($eventos->pluck('evento')->all())->toBe(['criado', 'atualizado', 'excluido'])
        ->and($eventos->pluck('user_id')->unique()->all())->toBe([$user->id])
        ->and($eventos[1]->valores_antigos)->toMatchArray(['nome' => 'Joana'])
        ->and($eventos[1]->valores_novos)->toMatchArray(['nome' => 'Joana Lima'])
        ->and($eventos[1]->descricao)->toContain('Beneficiário #'.$b->id);
});

it('não grava senha na auditoria', function () {
    $user = User::factory()->create();
    $user->update(['password' => 'outra-senha-123']);

    $alteracao = Auditoria::where('auditable_type', User::class)->where('evento', 'atualizado')->first();

    expect(json_encode($alteracao->valores_novos))->not->toContain('password');
});

it('registra login e tentativa recusada', function () {
    $user = User::factory()->create(['password' => 'segredo123']);

    $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'errada'])->assertUnprocessable();
    $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'segredo123'])->assertOk();

    $this->assertDatabaseHas('auditorias', ['evento' => 'login_falhou']);
    $this->assertDatabaseHas('auditorias', ['evento' => 'login', 'user_id' => $user->id]);
});

it('lista com filtros e paginação', function () {
    autenticar();
    Beneficiario::factory()->count(3)->create();

    $this->getJson('/api/auditoria?evento=criado&modelo='.urlencode(Beneficiario::class).'&per_page=5')
        ->assertOk()
        ->assertJsonPath('total', 3)
        ->assertJsonPath('data.0.modelo', 'Beneficiário');

    $this->getJson('/api/auditoria/filtros')->assertOk()->assertJsonStructure(['eventos', 'modelos', 'usuarios']);
});
