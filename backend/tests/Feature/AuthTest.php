<?php

use App\Models\User;

it('faz login e devolve um token', function () {
    $user = User::factory()->create(['password' => 'segredo123']);

    $response = $this->postJson('/api/auth/login', [
        'email' => $user->email,
        'password' => 'segredo123',
    ]);

    $response->assertOk()->assertJsonStructure(['token', 'user' => ['id', 'name', 'email']]);

    $this->withToken($response->json('token'))
        ->getJson('/api/auth/me')
        ->assertOk()
        ->assertJsonPath('email', $user->email);
});

it('recusa credenciais inválidas', function () {
    $user = User::factory()->create(['password' => 'segredo123']);

    $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'errada'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');
});

it('bloqueia rotas protegidas sem token', function () {
    $this->getJson('/api/beneficiarios')->assertUnauthorized();
});

it('altera a senha exigindo a senha atual', function () {
    $user = User::factory()->create(['password' => 'segredo123']);
    $token = $user->createToken('teste')->plainTextToken;

    $this->withToken($token)->putJson('/api/auth/me/password', [
        'current_password' => 'errada',
        'password' => 'novasenha1',
        'password_confirmation' => 'novasenha1',
    ])->assertJsonValidationErrors('current_password');

    $this->withToken($token)->putJson('/api/auth/me/password', [
        'current_password' => 'segredo123',
        'password' => 'novasenha1',
        'password_confirmation' => 'novasenha1',
    ])->assertOk();

    expect(Hash::check('novasenha1', $user->fresh()->password))->toBeTrue();
});
