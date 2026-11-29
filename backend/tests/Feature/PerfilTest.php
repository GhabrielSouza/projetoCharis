<?php

use App\Models\User;

function usuario(string $perfil, array $extra = []): User
{
    return User::factory()->create(['perfil' => $perfil, ...$extra]);
}

it('libera para cada perfil apenas o que lhe cabe', function (string $perfil, array $liberadas, array $bloqueadas) {
    autenticar(usuario($perfil));

    foreach ($liberadas as $rota) {
        expect($this->getJson($rota)->status())->toBe(200, "{$perfil} deveria acessar {$rota}");
    }
    foreach ($bloqueadas as $rota) {
        expect($this->getJson($rota)->status())->toBe(403, "{$perfil} não deveria acessar {$rota}");
    }
})->with([
    'admin' => ['admin', ['/api/beneficiarios', '/api/financeiro/resumo', '/api/auditoria', '/api/usuarios'], []],
    'secretário' => ['secretario', ['/api/beneficiarios', '/api/dashboard', '/api/salas', '/api/notificacoes'], ['/api/financeiro/resumo', '/api/auditoria', '/api/usuarios']],
    'tesoureiro' => ['tesoureiro', ['/api/financeiro/resumo', '/api/financeiro/lancamentos', '/api/notificacoes'], ['/api/beneficiarios', '/api/dashboard', '/api/auditoria', '/api/usuarios']],
]);

it('devolve o perfil no login e bloqueia usuário desativado', function () {
    $ativo = usuario('tesoureiro', ['password' => 'segredo123']);
    $inativo = usuario('secretario', ['password' => 'segredo123', 'ativo' => false]);

    $this->postJson('/api/auth/login', ['email' => $ativo->email, 'password' => 'segredo123'])
        ->assertOk()
        ->assertJsonPath('user.perfil', 'tesoureiro');

    $this->postJson('/api/auth/login', ['email' => $inativo->email, 'password' => 'segredo123'])
        ->assertJsonPath('errors.email.0', 'Este usuário está desativado. Procure um administrador.');
});

it('admin cria, altera e exclui usuários', function () {
    autenticar();

    $id = $this->postJson('/api/usuarios', [
        'name' => 'Tesoureira',
        'email' => 'tesouraria@charis.org',
        'perfil' => 'tesoureiro',
        'password' => 'senhaforte1',
        'password_confirmation' => 'senhaforte1',
    ])->assertCreated()->assertJsonPath('perfil', 'tesoureiro')->json('id');

    // senha em branco na edição mantém a atual
    $this->putJson("/api/usuarios/{$id}", ['name' => 'Tesoureira', 'email' => 'tesouraria@charis.org', 'perfil' => 'secretario', 'password' => ''])
        ->assertOk()
        ->assertJsonPath('perfil', 'secretario');
    expect(Hash::check('senhaforte1', User::find($id)->password))->toBeTrue();

    $this->deleteJson("/api/usuarios/{$id}")->assertOk();
});

it('não deixa o sistema sem administrador nem o usuário se excluir', function () {
    $admin = autenticar();

    $this->putJson("/api/usuarios/{$admin->id}", ['name' => $admin->name, 'email' => $admin->email, 'perfil' => 'secretario'])
        ->assertJsonPath('errors.perfil.0', 'O sistema precisa de pelo menos um administrador ativo.');

    $this->deleteJson("/api/usuarios/{$admin->id}")->assertUnprocessable();
});

it('desativar usuário derruba as sessões dele', function () {
    autenticar();
    $alvo = usuario('secretario');
    $alvo->createToken('teste');

    $this->putJson("/api/usuarios/{$alvo->id}", ['name' => $alvo->name, 'email' => $alvo->email, 'perfil' => 'secretario', 'ativo' => false])->assertOk();

    expect($alvo->tokens()->count())->toBe(0);
});
