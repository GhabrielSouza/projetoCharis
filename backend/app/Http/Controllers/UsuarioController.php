<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Gestão de usuários e perfis de acesso (somente administradores).
 */
class UsuarioController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(User::orderBy('name')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $dados = $this->validar($request);
        $user = User::create($dados);

        return response()->json($user, 201);
    }

    public function update(Request $request, User $usuario): User
    {
        $dados = $this->validar($request, $usuario);

        if (empty($dados['password'])) {
            unset($dados['password']);
        }

        $perdeAdmin = $usuario->perfil === User::ADMIN
            && (($dados['perfil'] ?? User::ADMIN) !== User::ADMIN || ($dados['ativo'] ?? true) === false);

        if ($perdeAdmin) {
            $this->garantirOutroAdmin($usuario);
        }

        if ($usuario->is($request->user()) && ($dados['ativo'] ?? true) === false) {
            throw ValidationException::withMessages(['ativo' => 'Você não pode desativar o próprio usuário.']);
        }

        $usuario->update($dados);

        // Usuário desativado perde as sessões abertas.
        if (! $usuario->ativo) {
            $usuario->tokens()->delete();
        }

        return $usuario;
    }

    public function destroy(Request $request, User $usuario): JsonResponse
    {
        if ($usuario->is($request->user())) {
            throw ValidationException::withMessages(['usuario' => 'Você não pode excluir o próprio usuário.']);
        }

        if ($usuario->perfil === User::ADMIN) {
            $this->garantirOutroAdmin($usuario);
        }

        $usuario->tokens()->delete();
        $usuario->delete();

        return response()->json(['message' => 'Usuário excluído.']);
    }

    private function validar(Request $request, ?User $usuario = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($usuario?->id)],
            'perfil' => ['required', Rule::in(User::PERFIS)],
            'ativo' => ['sometimes', 'boolean'],
            'password' => [$usuario ? 'nullable' : 'required', 'string', 'min:8', 'confirmed'],
        ], [
            'email.unique' => 'Já existe um usuário com este e-mail.',
            'password.confirmed' => 'A confirmação da senha não corresponde.',
        ], ['name' => 'nome', 'password' => 'senha']);
    }

    /** Impede que o sistema fique sem nenhum administrador ativo. */
    private function garantirOutroAdmin(User $usuario): void
    {
        $outros = User::where('perfil', User::ADMIN)->where('ativo', true)->whereKeyNot($usuario->id)->exists();

        if (! $outros) {
            throw ValidationException::withMessages(['perfil' => 'O sistema precisa de pelo menos um administrador ativo.']);
        }
    }
}
