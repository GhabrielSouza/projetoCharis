<?php

use App\Models\CategoriaFinanceira;
use App\Models\LancamentoFinanceiro;

beforeEach(fn () => autenticar());

function categoria(string $tipo): CategoriaFinanceira
{
    return CategoriaFinanceira::where('tipo', $tipo)->firstOrFail();
}

function dadosLancamento(array $extra = []): array
{
    return [
        'tipo' => 'despesa',
        'descricao' => 'Compra de alimentos',
        'valor' => 350.75,
        'categoria_financeira_id' => categoria($extra['tipo'] ?? 'despesa')->id,
        'data_lancamento' => now()->toDateString(),
        'data_vencimento' => now()->addDays(5)->toDateString(),
        'status' => 'pendente',
        'favorecido' => 'Mercado Central',
        ...$extra,
    ];
}

it('vem com categorias padrão criadas pela migration', function () {
    $this->getJson('/api/financeiro/categorias?tipo=receita')
        ->assertOk()
        ->assertJsonFragment(['nome' => 'Doações']);
});

it('cria, baixa e cancela lançamentos', function () {
    $id = $this->postJson('/api/financeiro/lancamentos', dadosLancamento())
        ->assertCreated()
        ->assertJsonPath('valor', '350.75')
        ->assertJsonPath('status', 'pendente')
        ->assertJsonPath('vencido', false)
        ->json('id');

    $this->patchJson("/api/financeiro/lancamentos/{$id}/pagar", ['forma_pagamento' => 'PIX'])->assertOk();
    $this->assertDatabaseHas('lancamentos_financeiros', ['id' => $id, 'status' => 'pago', 'forma_pagamento' => 'PIX']);

    // não dá para pagar duas vezes
    $this->patchJson("/api/financeiro/lancamentos/{$id}/pagar")->assertUnprocessable();

    $this->patchJson("/api/financeiro/lancamentos/{$id}/cancelar")->assertOk();
    $this->assertDatabaseHas('lancamentos_financeiros', ['id' => $id, 'status' => 'cancelado', 'data_pagamento' => null]);
});

it('exige categoria do mesmo tipo e data de pagamento quando pago', function () {
    $this->postJson('/api/financeiro/lancamentos', dadosLancamento(['categoria_financeira_id' => categoria('receita')->id]))
        ->assertJsonValidationErrors('categoria_financeira_id');

    $this->postJson('/api/financeiro/lancamentos', dadosLancamento(['status' => 'pago']))
        ->assertJsonPath('errors.data_pagamento.0', 'Informe a data de pagamento para lançamentos pagos.');
});

it('calcula o resumo e filtra vencidos', function () {
    $this->postJson('/api/financeiro/lancamentos', dadosLancamento(['tipo' => 'receita', 'valor' => 1000, 'status' => 'pago', 'data_pagamento' => now()->toDateString()]))->assertCreated();
    $this->postJson('/api/financeiro/lancamentos', dadosLancamento(['valor' => 300, 'status' => 'pago', 'data_pagamento' => now()->toDateString()]))->assertCreated();
    $this->postJson('/api/financeiro/lancamentos', dadosLancamento(['valor' => 80, 'data_vencimento' => now()->subDay()->toDateString()]))->assertCreated();

    $this->getJson('/api/financeiro/resumo')
        ->assertOk()
        ->assertJsonPath('saldo_atual', 700)
        ->assertJsonPath('a_pagar', 80)
        ->assertJsonPath('vencidos', 1);

    $this->getJson('/api/financeiro/lancamentos?status=vencido')->assertJsonCount(1)->assertJsonPath('0.vencido', true);
});

it('não exclui categoria com lançamentos', function () {
    LancamentoFinanceiro::create(dadosLancamento());

    $this->deleteJson('/api/financeiro/categorias/'.categoria('despesa')->id)->assertUnprocessable();
});

it('gera o relatório financeiro em PDF', function () {
    $this->postJson('/api/financeiro/lancamentos', dadosLancamento())->assertCreated();

    $this->get('/api/financeiro/relatorio?data_inicio='.now()->startOfMonth()->toDateString().'&data_fim='.now()->endOfMonth()->toDateString())
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');
});
