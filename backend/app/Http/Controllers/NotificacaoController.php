<?php

namespace App\Http\Controllers;

use App\Models\Notificacao;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificacaoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $notificacoes = $request->user()->notificacoes()
            ->when($request->boolean('nao_lidas'), fn ($q) => $q->naoLidas())
            ->latest()
            ->paginate($request->integer('per_page', 10));

        return response()->json($notificacoes);
    }

    public function contagem(Request $request): JsonResponse
    {
        return response()->json([
            'nao_lidas' => $request->user()->notificacoes()->naoLidas()->count(),
        ]);
    }

    public function show(Request $request, Notificacao $notificacao): Notificacao
    {
        $this->garantirDono($request, $notificacao);

        return $notificacao;
    }

    public function marcarComoLida(Request $request, Notificacao $notificacao): JsonResponse
    {
        $this->garantirDono($request, $notificacao);

        $notificacao->update(['data_leitura' => $notificacao->data_leitura ?? now()]);

        return response()->json(['message' => 'Notificação marcada como lida.']);
    }

    public function marcarTodasComoLidas(Request $request): JsonResponse
    {
        $request->user()->notificacoes()->naoLidas()->update(['data_leitura' => now()]);

        return response()->json(['message' => 'Todas as notificações foram marcadas como lidas.']);
    }

    private function garantirDono(Request $request, Notificacao $notificacao): void
    {
        abort_unless($notificacao->user_id === $request->user()->id, 404);
    }
}
