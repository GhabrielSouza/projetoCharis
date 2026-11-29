<?php

namespace App\Listeners;

use App\Events\NotificacaoAniversario;
use App\Models\Notificacao;
use App\Models\User;

class SendNotificacaoAniversario
{
    /**
     * Cria uma notificação de aniversário para cada usuário do sistema.
     */
    public function handle(NotificacaoAniversario $event): void
    {
        $profissional = $event->profissional;

        User::query()->pluck('id')->each(fn (int $userId) => Notificacao::create([
            'tipo' => 'aniversario',
            'titulo' => 'Hoje é aniversário de '.$profissional->nome_completo,
            'dados' => [
                'profissional_id' => $profissional->id,
                'nome' => $profissional->nome_completo,
                'data_nascimento' => $profissional->data_nascimento?->format('Y-m-d'),
            ],
            'user_id' => $userId,
        ]));
    }
}
