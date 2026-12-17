<?php

namespace App\Services\WhatsApp;

use App\Models\Agendamento;
use App\Models\Beneficiario;
use App\Models\BotConversa;
use App\Models\Notificacao;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Máquina de estados do bot de atendimento (sem IA, só menus).
 *
 * Recebe a conversa e o que a pessoa digitou (ou o id do botão clicado)
 * e devolve a lista de respostas a enviar. Cada resposta é
 * ['texto' => '...'] ou ['texto' => '...', 'botoes' => [id => título]].
 */
class FluxoAtendimento
{
    public const INICIO = 'inicio';
    public const MENU = 'menu';
    public const CPF = 'cpf';
    public const NASCIMENTO = 'nascimento';
    public const AGENDAMENTO = 'agendamento';
    public const CONFIRMA_CANCELAMENTO = 'confirma_cancelamento';
    public const RECADO = 'recado';

    public function responder(BotConversa $conversa, string $entrada): array
    {
        $entrada = trim($entrada);
        $comando = mb_strtolower($entrada);

        $expirou = $conversa->ultima_interacao
            && $conversa->ultima_interacao->lt(now()->subMinutes(config('bot.expira_minutos')));

        if ($conversa->etapa === self::INICIO || $expirou) {
            return $this->boasVindas($conversa);
        }

        if (in_array($comando, ['0', 'menu', 'voltar'], true)) {
            return $this->menu($conversa);
        }

        return match ($conversa->etapa) {
            self::MENU => $this->escolherOpcao($conversa, $comando),
            self::CPF => $this->receberCpf($conversa, $entrada),
            self::NASCIMENTO => $this->receberNascimento($conversa, $entrada),
            self::AGENDAMENTO => $this->opcaoAgendamento($conversa, $comando),
            self::CONFIRMA_CANCELAMENTO => $this->confirmarCancelamento($conversa, $comando),
            self::RECADO => $this->receberRecado($conversa, $entrada),
            default => $this->boasVindas($conversa),
        };
    }

    // ------------------------------------------------------------ menu

    private function boasVindas(BotConversa $conversa): array
    {
        $conversa->irPara(self::MENU);

        return [$this->texto($this->t('boas_vindas')."\n\n".$this->t('menu'))];
    }

    private function menu(BotConversa $conversa, ?string $antes = null): array
    {
        $conversa->irPara(self::MENU);

        return [$this->texto(($antes ? $antes."\n\n" : '').$this->t('menu'))];
    }

    private function escolherOpcao(BotConversa $conversa, string $opcao): array
    {
        return match ($opcao) {
            '1' => $this->pedirCpf($conversa),
            '2' => [$this->texto($this->t('cesta_basica')), ...$this->menu($conversa)],
            '3' => [$this->texto($this->t('horarios')), ...$this->menu($conversa)],
            '4' => $this->pedirRecado($conversa),
            default => $this->menu($conversa, 'Não entendi. Responda só com o número da opção:'),
        };
    }

    // ------------------------------------------------------------ agendamento

    private function pedirCpf(BotConversa $conversa): array
    {
        $conversa->irPara(self::CPF);

        return [$this->texto("Para sua segurança, digite o *CPF* do beneficiário (só os números).\n\n".$this->t('rodape_menu'))];
    }

    private function receberCpf(BotConversa $conversa, string $entrada): array
    {
        $cpf = preg_replace('/\D/', '', $entrada);

        if (strlen($cpf) !== 11) {
            return $this->tentativaErrada($conversa, 'CPF inválido. Digite os 11 números do CPF.');
        }

        $conversa->irPara(self::NASCIMENTO, ['cpf' => $cpf]);

        return [$this->texto('Agora digite a *data de nascimento* do beneficiário (ex.: 25/03/1980).')];
    }

    private function receberNascimento(BotConversa $conversa, string $entrada): array
    {
        $data = $this->lerData($entrada);

        if (! $data) {
            return $this->tentativaErrada($conversa, 'Data inválida. Use o formato dia/mês/ano, ex.: 25/03/1980.');
        }

        $beneficiario = Beneficiario::query()
            ->whereRaw("REPLACE(REPLACE(REPLACE(cpf, '.', ''), '-', ''), ' ', '') = ?", [$conversa->dado('cpf')])
            ->whereDate('data_nascimento', $data)
            ->first();

        if (! $beneficiario) {
            return $this->tentativaErrada(
                $conversa,
                'Não encontramos um cadastro com esse CPF e data de nascimento. Confira e digite a data de novo.',
                voltarPara: 'Não conseguimos localizar o cadastro. Se precisar, escolha a opção 4 para falar com a secretaria.'
            );
        }

        $agendamento = Agendamento::query()
            ->with('areaAtendimento')
            ->where('beneficiario_id', $beneficiario->id)
            ->where('status_agendamento', Agendamento::STATUS_PENDENTE)
            ->where('data_hora_agendamento', '>=', now()->startOfDay())
            ->orderBy('data_hora_agendamento')
            ->first();

        $primeiroNome = strtok($beneficiario->nome, ' ');

        if (! $agendamento) {
            return $this->menu($conversa, "Olá, {$primeiroNome}! Você não tem agendamentos marcados no momento.");
        }

        $conversa->irPara(self::AGENDAMENTO, [
            'beneficiario_id' => $beneficiario->id,
            'agendamento_id' => $agendamento->id,
        ]);

        return [[
            'texto' => "Olá, {$primeiroNome}! Seu próximo agendamento:\n\n"
                .'*Data:* '.$agendamento->data_hora_agendamento->format('d/m/Y \à\s H:i')."\n"
                .'*Área:* '.($agendamento->areaAtendimento?->nome_area ?? 'Atendimento'),
            'botoes' => ['2' => 'Cancelar agendamento', '0' => 'Voltar ao menu'],
        ]];
    }

    private function opcaoAgendamento(BotConversa $conversa, string $opcao): array
    {
        if ($opcao !== '2') {
            return [[
                'texto' => 'Escolha uma das opções:',
                'botoes' => ['2' => 'Cancelar agendamento', '0' => 'Voltar ao menu'],
            ]];
        }

        $conversa->etapa = self::CONFIRMA_CANCELAMENTO;

        return [[
            'texto' => 'Tem certeza que deseja *cancelar* esse agendamento?',
            'botoes' => ['sim' => 'Sim, cancelar', 'nao' => 'Não'],
        ]];
    }

    private function confirmarCancelamento(BotConversa $conversa, string $opcao): array
    {
        if (! in_array($opcao, ['sim', 's', '1'], true)) {
            return $this->menu($conversa, 'Tudo certo, seu agendamento continua marcado.');
        }

        $agendamento = Agendamento::query()
            ->with('beneficiario')
            ->whereKey($conversa->dado('agendamento_id'))
            ->where('beneficiario_id', $conversa->dado('beneficiario_id'))
            ->first();

        if (! $agendamento?->isPendente()) {
            return $this->menu($conversa, 'Esse agendamento não pode mais ser cancelado por aqui. Fale com a secretaria (opção 4).');
        }

        DB::transaction(function () use ($agendamento, $conversa) {
            $agendamento->update([
                'status_agendamento' => Agendamento::STATUS_CANCELADO,
                'observacoes_agendamento' => trim(($agendamento->observacoes_agendamento ?? '')
                    ."\nCancelado pelo beneficiário via WhatsApp em ".now()->format('d/m/Y H:i').'.'),
            ]);

            $this->notificarEquipe(
                'whatsapp_cancelamento',
                $agendamento->beneficiario->nome.' cancelou o agendamento de '
                    .$agendamento->data_hora_agendamento->format('d/m/Y H:i').' pelo WhatsApp',
                ['agendamento_id' => $agendamento->id, 'telefone' => $conversa->telefone],
            );
        });

        return $this->menu($conversa, 'Agendamento cancelado. A secretaria foi avisada.');
    }

    // ------------------------------------------------------------ recado

    private function pedirRecado(BotConversa $conversa): array
    {
        $conversa->irPara(self::RECADO);

        return [$this->texto("Escreva sua mensagem em *uma única mensagem* com seu nome. A secretaria vai retornar o contato por este número.\n\n".$this->t('rodape_menu'))];
    }

    private function receberRecado(BotConversa $conversa, string $entrada): array
    {
        if (mb_strlen($entrada) < 3) {
            return [$this->texto('A mensagem ficou muito curta. Escreva seu recado, por favor.')];
        }

        $this->notificarEquipe('whatsapp_recado', 'Recado pelo WhatsApp de +'.$conversa->telefone, [
            'telefone' => $conversa->telefone,
            'mensagem' => mb_substr($entrada, 0, 1000),
        ]);

        return $this->menu($conversa, 'Recado enviado! A secretaria vai retornar em breve.');
    }

    // ------------------------------------------------------------ apoio

    private function tentativaErrada(BotConversa $conversa, string $mensagem, ?string $voltarPara = null): array
    {
        $conversa->tentativas++;

        if ($conversa->tentativas >= config('bot.max_tentativas')) {
            return $this->menu($conversa, $voltarPara ?? 'Muitas tentativas. Voltando ao menu.');
        }

        return [$this->texto($mensagem)];
    }

    private function notificarEquipe(string $tipo, string $titulo, array $dados): void
    {
        User::query()
            ->where('ativo', true)
            ->whereIn('perfil', [User::ADMIN, User::SECRETARIO])
            ->pluck('id')
            ->each(fn (int $userId) => Notificacao::create([
                'tipo' => $tipo,
                'titulo' => $titulo,
                'dados' => $dados,
                'user_id' => $userId,
            ]));
    }

    private function lerData(string $entrada): ?string
    {
        if (! preg_match('#^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$#', trim($entrada), $m)) {
            return null;
        }

        if (! checkdate((int) $m[2], (int) $m[1], (int) $m[3])) {
            return null;
        }

        return Carbon::createFromDate((int) $m[3], (int) $m[2], (int) $m[1])->toDateString();
    }

    private function texto(string $texto): array
    {
        return ['texto' => $texto];
    }

    private function t(string $chave): string
    {
        return config("bot.textos.{$chave}");
    }
}
