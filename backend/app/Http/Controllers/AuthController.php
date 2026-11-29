<?php

namespace App\Http\Controllers;

use App\Models\Auditoria;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            Auditoria::registrar('login_falhou', $user, [], ['email' => $credentials['email']], "Tentativa de login recusada ({$credentials['email']})");

            throw ValidationException::withMessages([
                'email' => 'E-mail ou senha inválidos.',
            ]);
        }

        if (! $user->ativo) {
            Auditoria::registrar('login_falhou', $user, [], ['email' => $credentials['email']], "Login de usuário desativado ({$credentials['email']})");

            throw ValidationException::withMessages(['email' => 'Este usuário está desativado. Procure um administrador.']);
        }

        $token = $user->createToken($request->userAgent() ?? 'charis-web')->plainTextToken;
        Auditoria::registrar('login', $user, descricao: "Login de {$user->name}", userId: $user->id);

        return response()->json([
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();
        Auditoria::registrar('logout', $request->user(), descricao: "Logout de {$request->user()->name}");

        return response()->json(['message' => 'Sessão encerrada.']);
    }

    public function me(Request $request): User
    {
        return $request->user();
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
        ], [
            'email.unique' => 'O e-mail já está em uso por outro usuário.',
        ]);

        $user->update($data);

        return response()->json([
            'message' => 'Perfil atualizado com sucesso.',
            'user' => $user,
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [
            'current_password.current_password' => 'A senha atual está incorreta.',
            'password.confirmed' => 'A confirmação da nova senha não corresponde.',
        ]);

        $user = $request->user();
        $user->update(['password' => $request->input('password')]);

        // Invalida os outros dispositivos, mantendo a sessão atual.
        $user->tokens()->where('id', '!=', $user->currentAccessToken()->id)->delete();

        return response()->json(['message' => 'Senha alterada com sucesso.']);
    }
}
