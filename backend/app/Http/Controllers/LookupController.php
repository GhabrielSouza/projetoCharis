<?php

namespace App\Http\Controllers;

use App\Http\Requests\BeneficiarioRequest;
use App\Models\AreaAtuacao;
use App\Models\Cidade;
use App\Models\Profissional;
use App\Models\TipoDeAtendimento;
use Carbon\CarbonPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Dados de apoio para selects/autocompletes do front-end.
 */
class LookupController extends Controller
{
    public function areas(): JsonResponse
    {
        return response()->json(AreaAtuacao::orderBy('nome_area')->get(['id', 'nome_area']));
    }

    public function tiposAtendimento(): JsonResponse
    {
        return response()->json(TipoDeAtendimento::orderBy('nome')->get(['id', 'nome']));
    }

    public function cidades(Request $request): JsonResponse
    {
        $cidades = Cidade::query()
            ->with('estado:id,sigla')
            ->when($request->filled('search'), fn ($q) => $q->where('nome', 'like', '%'.$request->input('search').'%'))
            ->when($request->filled('estado_id'), fn ($q) => $q->where('estado_id', $request->integer('estado_id')))
            ->orderBy('nome')
            ->limit(50)
            ->get(['id', 'nome', 'estado_id']);

        return response()->json($cidades);
    }

    public function horarios(): JsonResponse
    {
        $horarios = collect(CarbonPeriod::create('today 08:00', '30 minutes', 'today 19:00'))
            ->map(fn ($hora) => $hora->format('H:i'))
            ->values();

        return response()->json($horarios);
    }

    public function opcoes(): JsonResponse
    {
        return response()->json([
            'perfis' => Profissional::PERFIS,
            'limitacoes' => BeneficiarioRequest::LIMITACOES,
            'sexos' => ['Masculino', 'Feminino', 'Outro'],
            'escolaridades' => [
                'Analfabeto',
                'Fundamental Incompleto',
                'Fundamental Completo',
                'Médio Incompleto',
                'Médio Completo',
                'Superior Incompleto',
                'Superior Completo',
                'Pós-graduação',
            ],
        ]);
    }
}
