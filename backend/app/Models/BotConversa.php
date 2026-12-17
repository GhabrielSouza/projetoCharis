<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Estado da conversa de um número de WhatsApp com o bot de atendimento.
 */
class BotConversa extends Model
{
    protected $table = 'bot_conversas';

    protected $fillable = [
        'telefone',
        'etapa',
        'dados',
        'tentativas',
        'ultima_mensagem_id',
        'ultima_interacao',
    ];

    protected $attributes = [
        'etapa' => 'inicio',
        'tentativas' => 0,
    ];

    protected function casts(): array
    {
        return [
            'dados' => 'array',
            'tentativas' => 'integer',
            'ultima_interacao' => 'datetime',
        ];
    }

    /** Muda de etapa zerando as tentativas. */
    public function irPara(string $etapa, array $dados = []): void
    {
        $this->etapa = $etapa;
        $this->tentativas = 0;
        $this->dados = $dados ?: null;
    }

    public function dado(string $chave): mixed
    {
        return $this->dados[$chave] ?? null;
    }

    public function guardar(string $chave, mixed $valor): void
    {
        $this->dados = array_merge($this->dados ?? [], [$chave => $valor]);
    }
}
