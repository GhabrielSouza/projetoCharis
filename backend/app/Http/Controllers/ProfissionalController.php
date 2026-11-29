<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfissionalRequest;
use App\Models\Profissional;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfissionalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $profissionais = Profissional::query()
            ->with('areaAtuacao:id,nome_area')
            ->when($request->filled('search'), function ($q) use ($request) {
                $search = $request->input('search');
                $q->where(fn ($q) => $q->where('nome_completo', 'like', "%{$search}%")
                    ->orWhere('numero_registro', 'like', "%{$search}%")
                    ->orWhere('perfil', 'like', "%{$search}%"));
            })
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->orderBy('nome_completo')
            ->get();

        return response()->json($profissionais);
    }

    public function store(ProfissionalRequest $request): JsonResponse
    {
        $profissional = Profissional::create($request->validated());

        return response()->json($profissional->load('areaAtuacao'), 201);
    }

    public function show(Profissional $profissional): Profissional
    {
        return $profissional
            ->load([
                'areaAtuacao',
                'salas' => fn ($q) => $q->withCount('alunos'),
                'atendimentosRealizados' => fn ($q) => $q->with('beneficiario:id,nome', 'tipoDeAtendimento:id,nome')->latest('data_hora_atendimento')->limit(20),
                'agendamentos' => fn ($q) => $q->with('beneficiario:id,nome')->where('status_agendamento', 'pendente')->orderBy('data_hora_agendamento'),
            ])
            ->loadCount('atendimentosRealizados');
    }

    public function update(ProfissionalRequest $request, Profissional $profissional): Profissional
    {
        $profissional->update($request->validated());

        return $profissional->load('areaAtuacao');
    }

    public function destroy(Profissional $profissional): JsonResponse
    {
        $profissional->delete();

        return response()->json(['message' => 'Profissional removido com sucesso.']);
    }

    public function toggleStatus(Profissional $profissional): JsonResponse
    {
        $profissional->update([
            'status' => $profissional->status === 'ativo' ? 'inativo' : 'ativo',
        ]);

        return response()->json([
            'message' => 'Profissional '.($profissional->status === 'ativo' ? 'ativado' : 'inativado').' com sucesso.',
            'status' => $profissional->status,
        ]);
    }
}
