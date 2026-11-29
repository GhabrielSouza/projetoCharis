<?php

namespace App\Http\Controllers;

use App\Http\Requests\BeneficiarioRequest;
use App\Models\Beneficiario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BeneficiarioController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $beneficiarios = Beneficiario::query()
            ->with('cidade:id,nome,estado_id', 'cidade.estado:id,sigla')
            ->when($request->filled('search'), function ($q) use ($request) {
                $search = $request->input('search');
                $q->where(fn ($q) => $q->where('nome', 'like', "%{$search}%")->orWhere('cpf', 'like', "%{$search}%"));
            })
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->input('status')))
            ->orderBy('nome')
            ->get();

        return response()->json($beneficiarios);
    }

    public function store(BeneficiarioRequest $request): JsonResponse
    {
        $beneficiario = Beneficiario::create($request->validated());

        return response()->json($beneficiario->load('cidade.estado'), 201);
    }

    public function show(Beneficiario $beneficiario): Beneficiario
    {
        return $beneficiario->load([
            'cidade.estado',
            'salas:id,nome',
            'agendamentos' => fn ($q) => $q->with('profissional:id,nome_completo', 'tipoDeAtendimento:id,nome')->latest('data_hora_agendamento'),
            'atendimentosRealizados' => fn ($q) => $q->with('profissional:id,nome_completo', 'tipoDeAtendimento:id,nome', 'areaAtendimento:id,nome_area')->latest('data_hora_atendimento'),
            'cestasBasicasEntregues' => fn ($q) => $q->latest('data_entrega'),
        ]);
    }

    public function update(BeneficiarioRequest $request, Beneficiario $beneficiario): Beneficiario
    {
        $beneficiario->update($request->validated());

        return $beneficiario->load('cidade.estado');
    }

    public function destroy(Beneficiario $beneficiario): JsonResponse
    {
        $beneficiario->delete();

        return response()->json(['message' => 'Beneficiário excluído com sucesso.']);
    }

    public function toggleStatus(Beneficiario $beneficiario): JsonResponse
    {
        $beneficiario->update([
            'status' => $beneficiario->status === 'ativo' ? 'inativo' : 'ativo',
        ]);

        return response()->json([
            'message' => 'Beneficiário '.($beneficiario->status === 'ativo' ? 'ativado' : 'inativado').' com sucesso.',
            'status' => $beneficiario->status,
        ]);
    }
}
