<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Libera a rota apenas para os perfis informados. Uso: ->middleware('perfil:admin,tesoureiro')
 */
class VerificaPerfil
{
    public function handle(Request $request, Closure $next, string ...$perfis): Response
    {
        $user = $request->user();

        abort_unless($user && $user->temPerfil(...$perfis), 403, 'Seu perfil não tem acesso a esta funcionalidade.');

        return $next($request);
    }
}
