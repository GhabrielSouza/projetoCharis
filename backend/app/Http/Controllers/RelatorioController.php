<?php

namespace App\Http\Controllers;

use App\Models\AreaAtuacao;
use App\Models\AtendimentoRealizado;
use App\Models\Beneficiario;
use App\Models\CestaBasicaEntregue;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * Relatórios em PDF. Todos os endpoints devolvem o arquivo para download.
 */
class RelatorioController extends Controller
{
    private const MESES = [
        1 => 'Janeiro', 2 => 'Fevereiro', 3 => 'Março', 4 => 'Abril',
        5 => 'Maio', 6 => 'Junho', 7 => 'Julho', 8 => 'Agosto',
        9 => 'Setembro', 10 => 'Outubro', 11 => 'Novembro', 12 => 'Dezembro',
    ];

    public function atendimentosPorPeriodo(Request $request): Response
    {
        $validated = $request->validate([
            'data_inicio' => ['required', 'date'],
            'data_fim' => ['required', 'date', 'after_or_equal:data_inicio'],
        ]);

        $atendimentos = AtendimentoRealizado::query()
            ->whereDate('data_hora_atendimento', '>=', $validated['data_inicio'])
            ->whereDate('data_hora_atendimento', '<=', $validated['data_fim'])
            ->with(['beneficiario', 'profissional', 'areaAtendimento', 'tipoDeAtendimento'])
            ->orderBy('data_hora_atendimento')
            ->get();

        return Pdf::loadView('pdf.relatorios.atendimentos_periodo', compact('atendimentos', 'validated'))
            ->download('atendimentos_periodo.pdf');
    }

    public function atendimentosPorBeneficiario(Request $request): Response
    {
        $validated = $request->validate([
            'beneficiario_id' => ['required', 'exists:beneficiarios,id'],
        ]);

        $beneficiario = Beneficiario::findOrFail($validated['beneficiario_id']);

        $atendimentos = $beneficiario->atendimentosRealizados()
            ->with(['profissional', 'areaAtendimento', 'tipoDeAtendimento'])
            ->orderBy('data_hora_atendimento')
            ->get();

        return Pdf::loadView('pdf.relatorios.atendimentos_beneficiario', compact('atendimentos', 'beneficiario'))
            ->download('atendimentos_beneficiario.pdf');
    }

    public function cestas(Request $request): Response
    {
        $validated = $request->validate([
            'beneficiario_id' => ['nullable', 'exists:beneficiarios,id'],
            'data_inicio' => ['nullable', 'date', 'required_with:data_fim'],
            'data_fim' => ['nullable', 'date', 'after_or_equal:data_inicio', 'required_with:data_inicio'],
        ]);

        $cestas = CestaBasicaEntregue::query()
            ->with('beneficiario')
            ->when($validated['beneficiario_id'] ?? null, fn ($q, $id) => $q->where('beneficiario_id', $id))
            ->when($validated['data_inicio'] ?? null, fn ($q, $inicio) => $q->whereDate('data_entrega', '>=', $inicio))
            ->when($validated['data_fim'] ?? null, fn ($q, $fim) => $q->whereDate('data_entrega', '<=', $fim))
            ->orderBy('data_entrega')
            ->get();

        return Pdf::loadView('pdf.relatorios.cestas', compact('cestas', 'validated'))
            ->download('cestas.pdf');
    }

    public function anual(Request $request): Response
    {
        $validated = $request->validate([
            'ano' => ['required', 'integer', 'min:2000', 'max:'.now()->year],
        ]);

        $ano = (int) $validated['ano'];
        $meses = self::MESES;

        $atendimentos = AtendimentoRealizado::whereYear('data_hora_atendimento', $ano)
            ->get(['id', 'profissional_id', 'data_hora_atendimento']);

        $cestas = CestaBasicaEntregue::whereYear('data_entrega', $ano)->get(['id', 'data_entrega']);

        $areas = AreaAtuacao::with('profissionais')->get();

        // atendimentos[profissional][mes]
        $contagem = $atendimentos
            ->groupBy('profissional_id')
            ->map(fn ($itens) => $itens->countBy(fn ($at) => $at->data_hora_atendimento->month));

        $atendimentosPorProfissional = [];
        $atendimentosPorArea = [];
        foreach ($areas as $area) {
            foreach (array_keys($meses) as $mes) {
                $atendimentosPorArea[$area->id][$mes] = 0;
            }
            foreach ($area->profissionais as $profissional) {
                foreach (array_keys($meses) as $mes) {
                    $total = $contagem[$profissional->id][$mes] ?? 0;
                    $atendimentosPorProfissional[$area->id][$profissional->id][$mes] = $total;
                    $atendimentosPorArea[$area->id][$mes] += $total;
                }
            }
        }

        $porMesAtend = $atendimentos->countBy(fn ($at) => $at->data_hora_atendimento->month);
        $porMesCestas = $cestas->countBy(fn ($c) => $c->data_entrega->month);

        $atendimentosPorMes = array_map(fn ($mes) => $porMesAtend[$mes] ?? 0, array_keys($meses));
        $cestasPorMes = array_map(fn ($mes) => $porMesCestas[$mes] ?? 0, array_keys($meses));

        $totalAnoAtendimentos = array_sum($atendimentosPorMes);
        $totalAnoCestas = array_sum($cestasPorMes);

        return Pdf::loadView('pdf.relatorios.relatorio_anual', compact(
            'validated',
            'meses',
            'areas',
            'atendimentosPorProfissional',
            'atendimentosPorArea',
            'atendimentosPorMes',
            'totalAnoAtendimentos',
            'cestasPorMes',
            'totalAnoCestas'
        ))->setPaper('a4', 'landscape')->download("relatorio_anual_{$ano}.pdf");
    }
}
