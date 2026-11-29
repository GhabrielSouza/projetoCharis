<?php

namespace App\Http\Controllers;

use App\Models\Agendamento;
use App\Models\AtendimentoRealizado;
use App\Models\Beneficiario;
use App\Models\CestaBasicaEntregue;
use App\Models\Profissional;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $ano = $request->integer('ano', now()->year);

        $profissionaisPorArea = Profissional::with('areaAtuacao:id,nome_area')
            ->get(['id', 'area_atuacao_id'])
            ->countBy(fn ($p) => $p->areaAtuacao?->nome_area ?? 'Não informada');

        return response()->json([
            'ano' => $ano,
            'totais' => [
                'beneficiarios' => Beneficiario::count(),
                'beneficiarios_ativos' => Beneficiario::where('status', 'ativo')->count(),
                'profissionais' => Profissional::count(),
                'cestas' => (int) CestaBasicaEntregue::sum('quantidade'),
                'atendimentos' => AtendimentoRealizado::count(),
                'agendamentos_pendentes' => Agendamento::where('status_agendamento', Agendamento::STATUS_PENDENTE)->count(),
            ],
            'beneficiarios_por_sexo' => Beneficiario::selectRaw('sexo, COUNT(*) as total')
                ->groupBy('sexo')
                ->pluck('total', 'sexo'),
            'profissionais_por_area' => $profissionaisPorArea,
            'atendimentos_por_mes' => $this->porMes(
                AtendimentoRealizado::whereYear('data_hora_atendimento', $ano)->pluck('data_hora_atendimento')
            ),
            'cestas_por_mes' => $this->porMes(
                CestaBasicaEntregue::whereYear('data_entrega', $ano)->get(['data_entrega', 'quantidade']),
                fn ($c) => $c->data_entrega,
                fn ($c) => $c->quantidade,
            ),
            'proximos_agendamentos' => Agendamento::with('beneficiario:id,nome', 'profissional:id,nome_completo')
                ->where('status_agendamento', Agendamento::STATUS_PENDENTE)
                ->where('data_hora_agendamento', '>=', today())
                ->orderBy('data_hora_agendamento')
                ->limit(5)
                ->get(),
        ]);
    }

    /**
     * Agrupa uma coleção por mês (1..12), sempre devolvendo os 12 meses.
     */
    private function porMes($itens, ?callable $data = null, ?callable $peso = null): array
    {
        $data ??= fn ($item) => $item;
        $peso ??= fn () => 1;

        $meses = array_fill(1, 12, 0);
        foreach ($itens as $item) {
            $meses[$data($item)->month] += $peso($item);
        }

        return array_values($meses);
    }
}
