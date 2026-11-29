<?php

namespace App\Http\Controllers;

use App\Http\Requests\LancamentoRequest;
use App\Models\CategoriaFinanceira;
use App\Models\LancamentoFinanceiro;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Gestão financeira: categorias, lançamentos (receitas/despesas), resumo e relatório.
 */
class FinanceiroController extends Controller
{
    // ---------------------------------------------------------------- categorias

    public function categorias(Request $request): JsonResponse
    {
        $categorias = CategoriaFinanceira::query()
            ->withCount('lancamentos')
            ->when($request->filled('tipo'), fn ($q) => $q->where('tipo', $request->input('tipo')))
            ->when($request->boolean('ativas'), fn ($q) => $q->where('ativo', true))
            ->orderBy('tipo')
            ->orderBy('nome')
            ->get();

        return response()->json($categorias);
    }

    public function salvarCategoria(Request $request, ?CategoriaFinanceira $categoria = null): JsonResponse
    {
        $dados = $request->validate([
            'nome' => [
                'required', 'string', 'max:100',
                Rule::unique('categorias_financeiras')->where('tipo', $request->input('tipo'))->ignore($categoria?->id),
            ],
            'tipo' => ['required', Rule::in(['receita', 'despesa'])],
            'ativo' => ['sometimes', 'boolean'],
        ], ['nome.unique' => 'Já existe uma categoria com esse nome para este tipo.']);

        if ($categoria?->exists && $categoria->tipo !== $dados['tipo'] && $categoria->lancamentos()->exists()) {
            throw ValidationException::withMessages(['tipo' => 'Não é possível mudar o tipo de uma categoria que já possui lançamentos.']);
        }

        $categoria ??= new CategoriaFinanceira();
        $criando = ! $categoria->exists;
        $categoria->fill($dados)->save();

        return response()->json($categoria->loadCount('lancamentos'), $criando ? 201 : 200);
    }

    public function excluirCategoria(CategoriaFinanceira $categoria): JsonResponse
    {
        if ($categoria->lancamentos()->withTrashed()->exists()) {
            throw ValidationException::withMessages(['categoria' => 'Esta categoria possui lançamentos. Desative-a em vez de excluir.']);
        }

        $categoria->delete();

        return response()->json(['message' => 'Categoria excluída.']);
    }

    // ---------------------------------------------------------------- lançamentos

    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'tipo' => ['nullable', Rule::in(['receita', 'despesa'])],
            'status' => ['nullable', Rule::in(['pendente', 'pago', 'cancelado', 'vencido'])],
            'data_inicio' => ['nullable', 'date'],
            'data_fim' => ['nullable', 'date'],
        ]);

        return response()->json($this->filtrar($request)->with('categoria:id,nome,tipo', 'usuario:id,name')->get());
    }

    public function store(LancamentoRequest $request): JsonResponse
    {
        $lancamento = LancamentoFinanceiro::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        return response()->json($lancamento->load('categoria:id,nome,tipo', 'usuario:id,name'), 201);
    }

    public function show(LancamentoFinanceiro $lancamento): LancamentoFinanceiro
    {
        return $lancamento->load('categoria:id,nome,tipo', 'usuario:id,name');
    }

    public function update(LancamentoRequest $request, LancamentoFinanceiro $lancamento): LancamentoFinanceiro
    {
        $lancamento->update($request->validated());

        return $lancamento->load('categoria:id,nome,tipo', 'usuario:id,name');
    }

    public function destroy(LancamentoFinanceiro $lancamento): JsonResponse
    {
        $lancamento->delete();

        return response()->json(['message' => 'Lançamento excluído.']);
    }

    public function pagar(Request $request, LancamentoFinanceiro $lancamento): JsonResponse
    {
        if ($lancamento->status !== 'pendente') {
            throw ValidationException::withMessages(['status' => 'Apenas lançamentos pendentes podem ser baixados.']);
        }

        $dados = $request->validate([
            'data_pagamento' => ['nullable', 'date', 'before_or_equal:today'],
            'forma_pagamento' => ['nullable', Rule::in(LancamentoFinanceiro::FORMAS_PAGAMENTO)],
        ]);

        $lancamento->update([
            'status' => 'pago',
            'data_pagamento' => $dados['data_pagamento'] ?? today(),
            'forma_pagamento' => $dados['forma_pagamento'] ?? $lancamento->forma_pagamento,
        ]);

        $acao = $lancamento->tipo === 'receita' ? 'Recebimento' : 'Pagamento';

        return response()->json(['message' => "{$acao} registrado."]);
    }

    public function cancelar(LancamentoFinanceiro $lancamento): JsonResponse
    {
        if ($lancamento->status === 'cancelado') {
            throw ValidationException::withMessages(['status' => 'O lançamento já está cancelado.']);
        }

        $lancamento->update(['status' => 'cancelado', 'data_pagamento' => null]);

        return response()->json(['message' => 'Lançamento cancelado.']);
    }

    // ---------------------------------------------------------------- resumo / relatório

    /**
     * Indicadores do painel. Valores realizados consideram a data de pagamento.
     */
    public function resumo(Request $request): JsonResponse
    {
        $ano = $request->integer('ano', now()->year);

        $pagosNoAno = LancamentoFinanceiro::where('status', 'pago')
            ->whereYear('data_pagamento', $ano)
            ->with('categoria:id,nome')
            ->get(['id', 'tipo', 'valor', 'data_pagamento', 'categoria_financeira_id']);

        $porMes = fn (string $tipo) => collect(range(1, 12))->map(
            fn ($mes) => round((float) $pagosNoAno->where('tipo', $tipo)->filter(fn ($l) => $l->data_pagamento->month === $mes)->sum('valor'), 2)
        );

        $porCategoria = fn (string $tipo) => $pagosNoAno->where('tipo', $tipo)
            ->groupBy(fn ($l) => $l->categoria?->nome ?? 'Sem categoria')
            ->map(fn ($itens) => round((float) $itens->sum('valor'), 2))
            ->sortDesc();

        $pendentes = LancamentoFinanceiro::where('status', 'pendente');

        $receitasAno = round((float) $pagosNoAno->where('tipo', 'receita')->sum('valor'), 2);
        $despesasAno = round((float) $pagosNoAno->where('tipo', 'despesa')->sum('valor'), 2);

        $saldoGeral = (float) LancamentoFinanceiro::where('status', 'pago')->where('tipo', 'receita')->sum('valor')
            - (float) LancamentoFinanceiro::where('status', 'pago')->where('tipo', 'despesa')->sum('valor');

        return response()->json([
            'ano' => $ano,
            'saldo_atual' => round($saldoGeral, 2),
            'receitas_ano' => $receitasAno,
            'despesas_ano' => $despesasAno,
            'resultado_ano' => round($receitasAno - $despesasAno, 2),
            'a_receber' => round((float) (clone $pendentes)->where('tipo', 'receita')->sum('valor'), 2),
            'a_pagar' => round((float) (clone $pendentes)->where('tipo', 'despesa')->sum('valor'), 2),
            'vencidos' => LancamentoFinanceiro::vencidos()->count(),
            'receitas_por_mes' => $porMes('receita'),
            'despesas_por_mes' => $porMes('despesa'),
            'receitas_por_categoria' => $porCategoria('receita'),
            'despesas_por_categoria' => $porCategoria('despesa'),
            'proximos_vencimentos' => LancamentoFinanceiro::with('categoria:id,nome')
                ->where('status', 'pendente')
                ->whereNotNull('data_vencimento')
                ->orderBy('data_vencimento')
                ->limit(6)
                ->get(),
            'formas_pagamento' => LancamentoFinanceiro::FORMAS_PAGAMENTO,
        ]);
    }

    public function relatorio(Request $request): Response
    {
        $validated = $request->validate([
            'data_inicio' => ['required', 'date'],
            'data_fim' => ['required', 'date', 'after_or_equal:data_inicio'],
            'tipo' => ['nullable', Rule::in(['receita', 'despesa'])],
            'status' => ['nullable', Rule::in(['pendente', 'pago', 'cancelado', 'vencido'])],
        ]);

        $lancamentos = $this->filtrar($request)->with('categoria:id,nome')->reorder('data_lancamento')->get();
        $validos = $lancamentos->where('status', '!=', 'cancelado');

        $totais = [
            'receitas' => (float) $validos->where('tipo', 'receita')->sum('valor'),
            'despesas' => (float) $validos->where('tipo', 'despesa')->sum('valor'),
            'receitas_pagas' => (float) $validos->where('tipo', 'receita')->where('status', 'pago')->sum('valor'),
            'despesas_pagas' => (float) $validos->where('tipo', 'despesa')->where('status', 'pago')->sum('valor'),
        ];

        $porCategoria = $validos->groupBy(fn ($l) => $l->tipo.'|'.($l->categoria?->nome ?? 'Sem categoria'))
            ->map(fn ($itens, $chave) => ['tipo' => explode('|', $chave)[0], 'categoria' => explode('|', $chave)[1], 'total' => (float) $itens->sum('valor')])
            ->sortBy(['tipo', 'categoria'])
            ->values();

        return Pdf::loadView('pdf.relatorios.financeiro', compact('lancamentos', 'totais', 'porCategoria', 'validated'))
            ->download('financeiro.pdf');
    }

    /** Filtros compartilhados entre a listagem e o relatório (pela data de competência). */
    private function filtrar(Request $request)
    {
        return LancamentoFinanceiro::query()
            ->when($request->filled('tipo'), fn ($q) => $q->where('tipo', $request->input('tipo')))
            ->when($request->input('status') === 'vencido', fn ($q) => $q->vencidos())
            ->when($request->filled('status') && $request->input('status') !== 'vencido', fn ($q) => $q->where('status', $request->input('status')))
            ->when($request->filled('categoria_id'), fn ($q) => $q->where('categoria_financeira_id', $request->integer('categoria_id')))
            ->when($request->filled('data_inicio'), fn ($q) => $q->whereDate('data_lancamento', '>=', $request->date('data_inicio')))
            ->when($request->filled('data_fim'), fn ($q) => $q->whereDate('data_lancamento', '<=', $request->date('data_fim')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->input('search');
                $q->where(fn ($q) => $q->where('descricao', 'like', "%{$s}%")->orWhere('favorecido', 'like', "%{$s}%")->orWhere('documento', 'like', "%{$s}%"));
            })
            ->orderByDesc('data_lancamento')
            ->orderByDesc('id');
    }
}
