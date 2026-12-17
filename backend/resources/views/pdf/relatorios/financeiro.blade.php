@php
    $brl = fn ($v) => 'R$ '.number_format((float) $v, 2, ',', '.');
    $statusLabel = ['pendente' => 'Pendente', 'pago' => 'Pago', 'cancelado' => 'Cancelado'];
@endphp
<!DOCTYPE html>
<html lang="pt-br">

<head>
    <meta charset="UTF-8">
    <title>Relatório Financeiro</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 25px; font-size: 11px; color: #333; }
        .header-table { width: 100%; margin-bottom: 15px; }
        .header-table td { vertical-align: middle; }
        .title { font-size: 18px; font-weight: bold; text-align: center; color: #3a5216; margin: 8px 0 4px; text-transform: uppercase; }
        .periodo { text-align: center; color: #666; margin-bottom: 15px; }
        .section { margin-top: 14px; border: 1px solid #d0d0d0; }
        .section-header { background-color: #e5edd3; font-weight: bold; padding: 5px 8px; border-bottom: 1px solid #cddca9; }
        .info-table { width: 100%; border-collapse: collapse; }
        .info-table th, .info-table td { border: 1px solid #e0e0e0; padding: 4px 6px; text-align: left; }
        .info-table th { background-color: #f9f9f9; }
        .num { text-align: right !important; white-space: nowrap; }
        .receita { color: #526e27; }
        .despesa { color: #b42318; }
        .cancelado { color: #999; text-decoration: line-through; }
        .cards { width: 100%; border-collapse: separate; border-spacing: 6px; }
        .cards td { border: 1px solid #d0d0d0; padding: 8px; text-align: center; width: 25%; }
        .cards .label { color: #666; font-size: 10px; display: block; }
        .cards .valor { font-size: 14px; font-weight: bold; }
        .footer { text-align: center; font-size: 10px; color: #555; margin-top: 25px; }
    </style>
</head>

<body>
    <table class="header-table">
        <tr>
            <td style="width:40%; text-align:left;">
                <img src="{{ public_path('imgs/pdf/logo-graca.png') }}" width="68" alt="Projeto Social Graça em Movimento">
            </td>
            <td style="width:20%;"></td>
            <td style="width:40%; text-align:right;">
                <img src="{{ public_path('imgs/pdf/igreja_logo.png') }}" width="105" alt="2ª Igreja Presbiteriana de Bom Jesus do Itabapoana">
            </td>
        </tr>
    </table>

    <div class="title">Relatório Financeiro</div>
    <div class="periodo">
        Competência: <strong>{{ \Carbon\Carbon::parse($validated['data_inicio'])->format('d/m/Y') }}</strong>
        a <strong>{{ \Carbon\Carbon::parse($validated['data_fim'])->format('d/m/Y') }}</strong>
        @isset($validated['tipo']) · Tipo: <strong>{{ $validated['tipo'] === 'receita' ? 'Receitas' : 'Despesas' }}</strong> @endisset
        @isset($validated['status']) · Status: <strong>{{ ucfirst($validated['status']) }}</strong> @endisset
    </div>

    <table class="cards">
        <tr>
            <td><span class="label">Receitas lançadas</span><span class="valor receita">{{ $brl($totais['receitas']) }}</span></td>
            <td><span class="label">Despesas lançadas</span><span class="valor despesa">{{ $brl($totais['despesas']) }}</span></td>
            <td><span class="label">Recebido / Pago</span><span class="valor">{{ $brl($totais['receitas_pagas']) }} / {{ $brl($totais['despesas_pagas']) }}</span></td>
            <td><span class="label">Resultado (lançado)</span><span class="valor">{{ $brl($totais['receitas'] - $totais['despesas']) }}</span></td>
        </tr>
    </table>

    <div class="section">
        <div class="section-header">Totais por categoria (exceto cancelados)</div>
        <table class="info-table">
            <thead>
                <tr><th>Tipo</th><th>Categoria</th><th class="num">Total</th></tr>
            </thead>
            <tbody>
                @forelse ($porCategoria as $linha)
                    <tr>
                        <td class="{{ $linha['tipo'] }}">{{ $linha['tipo'] === 'receita' ? 'Receita' : 'Despesa' }}</td>
                        <td>{{ $linha['categoria'] }}</td>
                        <td class="num">{{ $brl($linha['total']) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="3">Nenhum lançamento no período.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <div class="section">
        <div class="section-header">Lançamentos ({{ $lancamentos->count() }})</div>
        <table class="info-table">
            <thead>
                <tr>
                    <th>Data</th>
                    <th>Descrição</th>
                    <th>Categoria</th>
                    <th>Favorecido</th>
                    <th>Vencimento</th>
                    <th>Pagamento</th>
                    <th>Status</th>
                    <th class="num">Valor</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($lancamentos as $l)
                    <tr class="{{ $l->status === 'cancelado' ? 'cancelado' : '' }}">
                        <td>{{ $l->data_lancamento->format('d/m/Y') }}</td>
                        <td>{{ $l->descricao }}@if ($l->documento) <br><small>Doc: {{ $l->documento }}</small>@endif</td>
                        <td>{{ $l->categoria?->nome }}</td>
                        <td>{{ $l->favorecido ?: '—' }}</td>
                        <td>{{ $l->data_vencimento?->format('d/m/Y') ?? '—' }}</td>
                        <td>{{ $l->data_pagamento?->format('d/m/Y') ?? '—' }}{{ $l->forma_pagamento ? ' · '.$l->forma_pagamento : '' }}</td>
                        <td>{{ $statusLabel[$l->status] ?? $l->status }}</td>
                        <td class="num {{ $l->tipo }}">{{ $l->tipo === 'despesa' ? '-' : '' }}{{ $brl($l->valor) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="footer">Gerado em {{ now()->format('d/m/Y H:i') }} · Projeto Social Graça em Movimento</div>
</body>

</html>
