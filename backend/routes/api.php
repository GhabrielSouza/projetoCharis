<?php

use App\Http\Controllers\AgendamentoController;
use App\Http\Controllers\AtendimentoController;
use App\Http\Controllers\AuditoriaController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BeneficiarioController;
use App\Http\Controllers\CestaController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FinanceiroController;
use App\Http\Controllers\LookupController;
use App\Http\Controllers\NotificacaoController;
use App\Http\Controllers\ProfissionalController;
use App\Http\Controllers\RelatorioController;
use App\Http\Controllers\SalaController;
use App\Http\Controllers\UsuarioController;
use App\Http\Controllers\WhatsAppWebhookController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API do Projeto Charis — prefixo /api
|--------------------------------------------------------------------------
| Perfis: admin (tudo), secretario (cadastros e serviços), tesoureiro (financeiro).
| O admin passa em qualquer middleware "perfil:...".
*/

Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

// Webhook do bot de WhatsApp (Meta Cloud API) — público, validado por assinatura.
Route::get('/whatsapp/webhook', [WhatsAppWebhookController::class, 'verificar']);
Route::post('/whatsapp/webhook', [WhatsAppWebhookController::class, 'receber'])->middleware('throttle:120,1');

Route::middleware('auth:sanctum')->group(function () {
    // ------------------------------------------------------------ todos os perfis
    Route::prefix('auth')->controller(AuthController::class)->group(function () {
        Route::post('/logout', 'logout');
        Route::get('/me', 'me');
        Route::put('/me', 'updateProfile');
        Route::put('/me/password', 'changePassword');
    });

    Route::prefix('notificacoes')->controller(NotificacaoController::class)->group(function () {
        Route::get('/', 'index');
        Route::get('/contagem', 'contagem');
        Route::post('/marcar-todas-como-lidas', 'marcarTodasComoLidas');
        Route::get('/{notificacao}', 'show');
        Route::patch('/{notificacao}/lida', 'marcarComoLida');
    });

    // ------------------------------------------------------------ secretaria
    Route::middleware('perfil:secretario')->group(function () {
        Route::get('/dashboard', DashboardController::class);

        Route::prefix('lookups')->controller(LookupController::class)->group(function () {
            Route::get('/areas', 'areas');
            Route::get('/tipos-atendimento', 'tiposAtendimento');
            Route::get('/cidades', 'cidades');
            Route::get('/horarios', 'horarios');
            Route::get('/opcoes', 'opcoes');
        });

        Route::patch('/beneficiarios/{beneficiario}/toggle-status', [BeneficiarioController::class, 'toggleStatus']);
        Route::apiResource('beneficiarios', BeneficiarioController::class);

        Route::patch('/profissionais/{profissional}/toggle-status', [ProfissionalController::class, 'toggleStatus']);
        Route::apiResource('profissionais', ProfissionalController::class)
            ->parameters(['profissionais' => 'profissional']);

        Route::get('/atendimentos/resumo', [AtendimentoController::class, 'resumo']);
        Route::apiResource('atendimentos', AtendimentoController::class);

        Route::prefix('agendamentos/{agendamento}')->controller(AgendamentoController::class)->group(function () {
            Route::post('/confirmar', 'confirmar');
            Route::patch('/cancelar', 'cancelar');
            Route::get('/prontuario', 'prontuario');
        });
        Route::apiResource('agendamentos', AgendamentoController::class);

        Route::apiResource('cestas', CestaController::class);

        Route::post('/salas/{sala}/alunos', [SalaController::class, 'adicionarAlunos']);
        Route::delete('/salas/{sala}/alunos/{beneficiario}', [SalaController::class, 'removerAluno']);
        Route::apiResource('salas', SalaController::class);

        Route::prefix('relatorios')->controller(RelatorioController::class)->group(function () {
            Route::get('/atendimentos/periodo', 'atendimentosPorPeriodo');
            Route::get('/atendimentos/beneficiario', 'atendimentosPorBeneficiario');
            Route::get('/cestas', 'cestas');
            Route::get('/anual', 'anual');
        });
    });

    // ------------------------------------------------------------ tesouraria
    Route::middleware('perfil:tesoureiro')->prefix('financeiro')->controller(FinanceiroController::class)->group(function () {
        Route::get('/resumo', 'resumo');
        Route::get('/relatorio', 'relatorio');

        Route::get('/categorias', 'categorias');
        Route::post('/categorias', 'salvarCategoria');
        Route::put('/categorias/{categoria}', 'salvarCategoria');
        Route::delete('/categorias/{categoria}', 'excluirCategoria');

        Route::get('/lancamentos', 'index');
        Route::post('/lancamentos', 'store');
        Route::get('/lancamentos/{lancamento}', 'show');
        Route::put('/lancamentos/{lancamento}', 'update');
        Route::delete('/lancamentos/{lancamento}', 'destroy');
        Route::patch('/lancamentos/{lancamento}/pagar', 'pagar');
        Route::patch('/lancamentos/{lancamento}/cancelar', 'cancelar');
    });

    // ------------------------------------------------------------ somente admin
    Route::middleware('perfil:admin')->group(function () {
        Route::prefix('auditoria')->controller(AuditoriaController::class)->group(function () {
            Route::get('/', 'index');
            Route::get('/filtros', 'filtros');
            Route::get('/{auditoria}', 'show');
        });

        Route::apiResource('usuarios', UsuarioController::class)->except('show');
    });
});
