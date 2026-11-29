<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

pest()->extend(Tests\TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

/**
 * Autentica um usuário via Sanctum e o devolve.
 */
function autenticar(?User $user = null): User
{
    $user ??= User::factory()->create(['perfil' => User::ADMIN]);
    Sanctum::actingAs($user);

    return $user;
}
