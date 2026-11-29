<?php

namespace App\Http\Controllers;

use App\Http\Requests\AtendimentoRequest;
use App\Models\Agendamento;
use App\Models\AtendimentoRealizado;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AtendimentoController extends Controller
{
    private const RELACOES = [
        'beneficiario:id,nome,cpf',
        'profissional:id,nome_completo',
        'areaAtendimento:id,nome_area',
        'tipoDeAtendimento:id,nome',
    ];

    public function index(Request $request): JsonResponse
    {
        $atendimentos = AtendimentoRealizado::query()
            ->with(self::RELACOES)
            ->when($request->filled('beneficiario_id'), fn ($q) => $q->where('beneficiario_id', $request->integer('beneficiario_id')))
            ->when($request->filled('profissional_id'), fn ($q) => $q->where('profissional_id', $request->integer('profissional_id')))
            ->when($request->filled('data_inicio'), fn ($q) => $q->whereDate('data_hora_atendimento', '>=', $request->date('data_inicio')))
            ->when($request->filled('data_fim'), fn ($q) => $q->whereDate('data_hora_atendimento', '<=', $request->date('data_fim')))
            ->latest('data_hora_atendimento')
            ->get();

        return response()->json($atendimentos);
    }

    public function resumo(): JsonResponse
    {
        return response()->json([
            'hoje' => AtendimentoRealizado::whereDate('data_hora_atendimento', today())->count(),
            'semana' => AtendimentoRealizado::whereBetween('data_hora_atendimento', [now()->startOfWeek(), now()->endOfWeek()])->count(),
            'agendamentos_pendentes' => Agendamento::where('status_agendamento', Agendamento::STATUS_PENDENTE)->count(),
            'agendamentos_cancelados' => Agendamento::where('status_agendamento', Agendamento::STATUS_CANCELADO)->count(),
        ]);
    }

    public function store(AtendimentoRequest $request): JsonResponse
    {
        $atendimento = DB::transaction(function () use ($request) {
            $atendimento = AtendimentoRealizado::create($request->validated());

            if ($atendimento->agendamento_origem_id) {
                Agendamento::whereKey($atendimento->agendamento_origem_id)
                    ->first()
                    ?->update(['status_agendamento' => Agendamento::STATUS_REALIZADO]);
            }

            return $atendimento;
        });

        return response()->json($atendimento->load(self::RELACOES), 201);
    }

    public function show(AtendimentoRealizado $atendimento): AtendimentoRealizado
    {
        return $atendimento->load([...self::RELACOES, 'agendamentoOrigem']);
    }

    public function update(AtendimentoRequest $request, AtendimentoRealizado $atendimento): AtendimentoRealizado
    {
        $atendimento->update($request->validated());

        return $atendimento->load(self::RELACOES);
    }

    public function destroy(AtendimentoRealizado $atendimento): JsonResponse
    {
        $atendimento->delete();

        return response()->json(['message' => 'Atendimento excluído com sucesso.']);
    }
}
