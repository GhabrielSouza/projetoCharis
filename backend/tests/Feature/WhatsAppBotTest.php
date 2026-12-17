<?php

use App\Models\Agendamento;
use App\Models\AreaAtuacao;
use App\Models\Beneficiario;
use App\Models\BotConversa;
use App\Models\Notificacao;
use App\Models\Profissional;
use App\Models\TipoDeAtendimento;
use App\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

const TELEFONE = '5511999990000';

beforeEach(function () {
    config([
        'services.whatsapp.token' => 'token-teste',
        'services.whatsapp.phone_number_id' => '123',
        'services.whatsapp.verify_token' => 'verifica-charis',
        'services.whatsapp.app_secret' => 'segredo',
        'services.whatsapp.api_url' => 'https://graph.facebook.com/v21.0',
    ]);

    Http::fake(['graph.facebook.com/*' => Http::response(['messages' => [['id' => 'wamid.x']]])]);
});

/** Simula a Meta enviando uma mensagem ao webhook, com assinatura válida. */
function mensagemWhatsApp(string $texto, ?string $botao = null, ?string $id = null)
{
    $mensagem = [
        'from' => TELEFONE,
        'id' => $id ?? 'wamid.'.uniqid(),
        'timestamp' => (string) time(),
        ...($botao
            ? ['type' => 'interactive', 'interactive' => ['type' => 'button_reply', 'button_reply' => ['id' => $botao, 'title' => $texto]]]
            : ['type' => 'text', 'text' => ['body' => $texto]]),
    ];

    $corpo = json_encode(['object' => 'whatsapp_business_account', 'entry' => [[
        'id' => '1',
        'changes' => [['field' => 'messages', 'value' => ['messaging_product' => 'whatsapp', 'messages' => [$mensagem]]]],
    ]]]);

    return test()->call('POST', '/api/whatsapp/webhook', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_HUB_SIGNATURE_256' => 'sha256='.hash_hmac('sha256', $corpo, 'segredo'),
    ], $corpo);
}

/** Texto da última mensagem enviada pelo bot. */
function ultimaResposta(): string
{
    $request = Http::recorded()->last()[0];

    return $request['text']['body'] ?? $request['interactive']['body']['text'];
}

function beneficiarioComAgendamento(): array
{
    $beneficiario = Beneficiario::factory()->create([
        'nome' => 'Maria da Silva',
        'cpf' => '123.456.789-09',
        'data_nascimento' => '1980-03-25',
    ]);

    $agendamento = Agendamento::create([
        'beneficiario_id' => $beneficiario->id,
        'profissional_id' => Profissional::factory()->create()->id,
        'tipo_de_atendimento_id' => TipoDeAtendimento::firstOrCreate(['nome' => 'Individual'])->id,
        'area_atendimento_id' => AreaAtuacao::firstOrCreate(['nome_area' => 'Psicologia'])->id,
        'data_hora_agendamento' => now()->addDays(3)->setTime(14, 0),
        'hora_registro' => '14:00',
    ]);

    return [$beneficiario, $agendamento];
}

it('responde à verificação do webhook da Meta', function () {
    $this->get('/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=verifica-charis&hub.challenge=abc123')
        ->assertOk()
        ->assertSee('abc123');

    $this->get('/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=errado&hub.challenge=abc123')
        ->assertForbidden();
});

it('recusa mensagens sem assinatura válida', function () {
    $this->postJson('/api/whatsapp/webhook', ['entry' => []], ['X-Hub-Signature-256' => 'sha256=falsa'])
        ->assertForbidden();

    Http::assertNothingSent();
});

it('mostra o menu na primeira mensagem', function () {
    mensagemWhatsApp('oi')->assertOk();

    expect(ultimaResposta())->toContain('Graça em Movimento')->toContain('1 - Ver meu próximo agendamento');
    Http::assertSent(fn (Request $r) => $r['to'] === TELEFONE && $r->hasHeader('Authorization', 'Bearer token-teste'));
    expect(BotConversa::first()->etapa)->toBe('menu');
});

it('responde com textos fixos e trata opção inválida', function () {
    mensagemWhatsApp('oi');

    mensagemWhatsApp('3');
    expect(Http::recorded()[1][0]['text']['body'])->toContain('Horários e endereço');

    mensagemWhatsApp('banana');
    expect(ultimaResposta())->toContain('Não entendi');
});

it('ignora a mesma mensagem entregue duas vezes', function () {
    mensagemWhatsApp('oi', id: 'wamid.repetida');
    mensagemWhatsApp('oi', id: 'wamid.repetida');

    Http::assertSentCount(1);
});

it('mostra o próximo agendamento com CPF e data de nascimento', function () {
    [, $agendamento] = beneficiarioComAgendamento();

    mensagemWhatsApp('oi');
    mensagemWhatsApp('1');
    mensagemWhatsApp('123.456.789-09');
    mensagemWhatsApp('25/03/1980');

    expect(ultimaResposta())
        ->toContain('Olá, Maria!')
        ->toContain($agendamento->data_hora_agendamento->format('d/m/Y'))
        ->toContain('Psicologia');
    expect(BotConversa::first()->etapa)->toBe('agendamento');
});

it('não revela dados com data de nascimento errada e volta ao menu após 3 tentativas', function () {
    beneficiarioComAgendamento();

    mensagemWhatsApp('oi');
    mensagemWhatsApp('1');
    mensagemWhatsApp('12345678909');

    mensagemWhatsApp('01/01/1990');
    expect(ultimaResposta())->toContain('Não encontramos')->not->toContain('Maria');

    mensagemWhatsApp('02/01/1990');
    mensagemWhatsApp('03/01/1990');
    expect(ultimaResposta())->toContain('opção 4');
    expect(BotConversa::first()->etapa)->toBe('menu');
});

it('cancela o agendamento pelo WhatsApp e avisa a secretaria', function () {
    [, $agendamento] = beneficiarioComAgendamento();
    $secretaria = User::factory()->create(['perfil' => User::SECRETARIO]);
    $tesoureiro = User::factory()->create(['perfil' => User::TESOUREIRO]);

    mensagemWhatsApp('oi');
    mensagemWhatsApp('1');
    mensagemWhatsApp('12345678909');
    mensagemWhatsApp('25/03/1980');
    mensagemWhatsApp('Cancelar agendamento', botao: '2');
    mensagemWhatsApp('Sim, cancelar', botao: 'sim');

    expect($agendamento->fresh()->status_agendamento)->toBe(Agendamento::STATUS_CANCELADO);
    expect($agendamento->fresh()->observacoes_agendamento)->toContain('via WhatsApp');
    expect(Notificacao::where('user_id', $secretaria->id)->where('tipo', 'whatsapp_cancelamento')->exists())->toBeTrue();
    expect(Notificacao::where('user_id', $tesoureiro->id)->exists())->toBeFalse();
    expect(ultimaResposta())->toContain('Agendamento cancelado');
});

it('mantém o agendamento quando a pessoa desiste de cancelar', function () {
    [, $agendamento] = beneficiarioComAgendamento();

    mensagemWhatsApp('oi');
    mensagemWhatsApp('1');
    mensagemWhatsApp('12345678909');
    mensagemWhatsApp('25/03/1980');
    mensagemWhatsApp('2');
    mensagemWhatsApp('Não', botao: 'nao');

    expect($agendamento->fresh()->isPendente())->toBeTrue();
});

it('envia recado para a secretaria', function () {
    $secretaria = User::factory()->create(['perfil' => User::SECRETARIO]);

    mensagemWhatsApp('oi');
    mensagemWhatsApp('4');
    mensagemWhatsApp('Sou a Joana, preciso remarcar minha consulta.');

    $notificacao = Notificacao::where('user_id', $secretaria->id)->firstOrFail();
    expect($notificacao->tipo)->toBe('whatsapp_recado');
    expect($notificacao->dados)->toMatchArray(['telefone' => TELEFONE, 'mensagem' => 'Sou a Joana, preciso remarcar minha consulta.']);
    expect(ultimaResposta())->toContain('Recado enviado');
});

it('volta ao menu depois de 30 minutos parado', function () {
    mensagemWhatsApp('oi');
    mensagemWhatsApp('1');

    $this->travel(31)->minutes();
    mensagemWhatsApp('12345678909');

    expect(ultimaResposta())->toContain('1 - Ver meu próximo agendamento');
    expect(BotConversa::first()->etapa)->toBe('menu');
});
