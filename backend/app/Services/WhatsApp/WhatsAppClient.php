<?php

namespace App\Services\WhatsApp;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Envia mensagens pela WhatsApp Cloud API (Meta).
 */
class WhatsAppClient
{
    /**
     * Envia uma resposta do bot: ['texto' => '...'] ou
     * ['texto' => '...', 'botoes' => ['id' => 'Título', ...]] (até 3 botões).
     */
    public function enviar(string $telefone, array $resposta): void
    {
        $payload = empty($resposta['botoes'])
            ? [
                'type' => 'text',
                'text' => ['body' => $resposta['texto'], 'preview_url' => false],
            ]
            : [
                'type' => 'interactive',
                'interactive' => [
                    'type' => 'button',
                    'body' => ['text' => $resposta['texto']],
                    'action' => [
                        'buttons' => collect($resposta['botoes'])
                            ->map(fn (string $titulo, string|int $id) => [
                                'type' => 'reply',
                                'reply' => ['id' => (string) $id, 'title' => mb_substr($titulo, 0, 20)],
                            ])
                            ->values()
                            ->all(),
                    ],
                ],
            ];

        $config = config('services.whatsapp');

        $response = Http::withToken((string) $config['token'])
            ->timeout(10)
            ->post(rtrim($config['api_url'], '/')."/{$config['phone_number_id']}/messages", [
                'messaging_product' => 'whatsapp',
                'recipient_type' => 'individual',
                'to' => $telefone,
                ...$payload,
            ]);

        if ($response->failed()) {
            Log::warning('Falha ao enviar mensagem do WhatsApp', [
                'status' => $response->status(),
                'erro' => $response->json('error.message'),
            ]);
        }
    }
}
