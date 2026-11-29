<?php

namespace App\Http\Controllers;

use App\Http\Requests\SalaRequest;
use App\Models\Auditoria;
use App\Models\Beneficiario;
use App\Models\Sala;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SalaController extends Controller
{
    public function index(): JsonResponse
    {
        $salas = Sala::with('profissional:id,nome_completo')
            ->withCount('alunos')
            ->orderBy('nome')
            ->get();

        return response()->json($salas);
    }

    public function store(SalaRequest $request): JsonResponse
    {
        $sala = Sala::create($request->validated());

        return response()->json($sala->load('profissional:id,nome_completo')->loadCount('alunos'), 201);
    }

    public function show(Sala $sala): Sala
    {
        return $sala->load([
            'profissional:id,nome_completo',
            'alunos' => fn ($q) => $q->select('beneficiarios.id', 'nome', 'cpf', 'telefone', 'data_nascimento', 'status')->orderBy('nome'),
        ]);
    }

    public function update(SalaRequest $request, Sala $sala): Sala
    {
        $sala->update($request->validated());

        return $sala->load('profissional:id,nome_completo')->loadCount('alunos');
    }

    public function destroy(Sala $sala): JsonResponse
    {
        $sala->delete();

        return response()->json(['message' => 'Sala excluída com sucesso.']);
    }

    public function adicionarAlunos(Request $request, Sala $sala): JsonResponse
    {
        $data = $request->validate([
            'beneficiario_ids' => ['required', 'array', 'min:1'],
            'beneficiario_ids.*' => ['integer', Rule::exists('beneficiarios', 'id')->whereNull('deleted_at')],
        ], [
            'beneficiario_ids.required' => 'Selecione ao menos um aluno.',
        ]);

        $resultado = $sala->alunos()->syncWithoutDetaching($data['beneficiario_ids']);

        if ($resultado['attached']) {
            Auditoria::registrar('alunos_adicionados', $sala, [], ['beneficiario_ids' => $resultado['attached']]);
        }

        return response()->json(['message' => 'Aluno(s) adicionado(s) à sala.']);
    }

    public function removerAluno(Sala $sala, Beneficiario $beneficiario): JsonResponse
    {
        if ($sala->alunos()->detach($beneficiario->id)) {
            Auditoria::registrar('aluno_removido', $sala, ['beneficiario_id' => $beneficiario->id, 'nome' => $beneficiario->nome]);
        }

        return response()->json(['message' => 'Aluno removido da sala.']);
    }
}
