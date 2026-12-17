<?php

namespace App\Http\Controllers;

use App\Models\BotConversa;
use App\Services\WhatsApp\FluxoAtendimento;
use App\Services\WhatsApp\WhatsAppClient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * Webhook da WhatsApp Cloud API. Rota pública: a Meta chama sem token do Sanctum,
 * e a autenticidade é garantida pela assinatura X-Hub-Signature-256.
 */
class WhatsAppWebhookController extends Controller
{
    /** Verificação feita pela Meta ao cadastrar o webhook. */
    public function verificar(Request $request): Response
    {
        $token = config('services.whatsapp.verify_token');

        abort_unless(
            $request->query('hub_mode') === 'subscribe'
                && filled($token)
                && hash_equals((string) $token, (string) $request->query('hub_verify_token')),
            403
        );

        return response((string) $request->query('hub_challenge'), 200)
            ->header('Content-Type', 'text/plain');
    }

    /** Mensagens recebidas. */
    public function receber(Request $request, FluxoAtendimento $fluxo, WhatsAppClient $whatsapp): JsonResponse
    {
        $this->validarAssinatura($request);

        foreach ($request->input('entry', []) as $entry) {
            foreach ($entry['changes'] ?? [] as $change) {
                foreach ($change['value']['messages'] ?? [] as $mensagem) {
                    $this->processar($mensagem, $fluxo, $whatsapp);
                }
            }
        }

        // A Meta só precisa de um 200; sem isso ela reenvia o evento.
        return response()->json(['ok' => true]);
    }

    private function processar(array $mensagem, FluxoAtendimento $fluxo, WhatsAppClient $whatsapp): void
    {
        $telefone = preg_replace('/\D/', '', (string) ($mensagem['from'] ?? ''));
        $id = $mensagem['id'] ?? null;

        if ($telefone === '') {
            return;
        }

        $entrada = match ($mensagem['type'] ?? null) {
            'text' => $mensagem['text']['body'] ?? '',
            'interactive' => $mensagem['interactive']['button_reply']['id']
                ?? $mensagem['interactive']['list_reply']['id']
                ?? '',
            'button' => $mensagem['button']['payload'] ?? $mensagem['button']['text'] ?? '',
            default => null, // áudio, imagem etc.
        };

        $respostas = DB::transaction(function () use ($telefone, $id, $entrada, $fluxo) {
            $conversa = BotConversa::query()->lockForUpdate()->firstOrNew(['telefone' => $telefone]);

            // A Meta pode entregar o mesmo evento mais de uma vez.
            if ($id && $conversa->exists && $conversa->ultima_mensagem_id === $id) {
                return [];
            }

            $respostas = $entrada === null
                ? [['texto' => 'Por enquanto só consigo ler mensagens de texto. Digite *0* para ver o menu.']]
                : $fluxo->responder($conversa, $entrada);

            $conversa->ultima_mensagem_id = $id;
            $conversa->ultima_interacao = now();
            $conversa->save();

            return $respostas;
        });

        foreach ($respostas as $resposta) {
            $whatsapp->enviar($telefone, $resposta);
        }
    }

    private function validarAssinatura(Request $request): void
    {
        $segredo = config('services.whatsapp.app_secret');

        if (blank($segredo)) {
            // Sem segredo configurado só aceitamos em ambiente local/testes.
            abort_if(app()->isProduction(), 403);

            return;
        }

        $esperado = 'sha256='.hash_hmac('sha256', $request->getContent(), $segredo);

        abort_unless(hash_equals($esperado, (string) $request->header('X-Hub-Signature-256')), 403);
    }
}
