<?php

namespace App\Http\Controllers;

use App\Models\Auditoria;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Consulta (somente leitura) do registro de auditoria.
 */
class AuditoriaController extends Controller
{
    public const EVENTOS = [
        'criado' => 'Criação',
        'atualizado' => 'Alteração',
        'excluido' => 'Exclusão',
        'restaurado' => 'Restauração',
        'login' => 'Login',
        'logout' => 'Logout',
        'login_falhou' => 'Login recusado',
        'alunos_adicionados' => 'Alunos adicionados',
        'aluno_removido' => 'Aluno removido',
    ];

    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'evento' => ['nullable', Rule::in(array_keys(self::EVENTOS))],
            'modelo' => ['nullable', Rule::in(array_keys(Auditoria::MODELOS))],
            'user_id' => ['nullable', 'integer'],
            'data_inicio' => ['nullable', 'date'],
            'data_fim' => ['nullable', 'date'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $registros = Auditoria::query()
            ->with('usuario:id,name')
            ->when($request->filled('evento'), fn ($q) => $q->where('evento', $request->input('evento')))
            ->when($request->filled('modelo'), fn ($q) => $q->where('auditable_type', $request->input('modelo')))
            ->when($request->filled('auditable_id'), fn ($q) => $q->where('auditable_id', $request->integer('auditable_id')))
            ->when($request->filled('user_id'), fn ($q) => $q->where('user_id', $request->integer('user_id')))
            ->when($request->filled('data_inicio'), fn ($q) => $q->whereDate('created_at', '>=', $request->date('data_inicio')))
            ->when($request->filled('data_fim'), fn ($q) => $q->whereDate('created_at', '<=', $request->date('data_fim')))
            ->when($request->filled('search'), fn ($q) => $q->where('descricao', 'like', '%'.$request->input('search').'%'))
            ->latest('created_at')
            ->latest('id')
            ->paginate($request->integer('per_page', 20));

        return response()->json($registros);
    }

    public function show(Auditoria $auditoria): Auditoria
    {
        return $auditoria->load('usuario:id,name,email');
    }

    /** Opções para os filtros da tela. */
    public function filtros(): JsonResponse
    {
        return response()->json([
            'eventos' => collect(self::EVENTOS)->map(fn ($label, $value) => compact('label', 'value'))->values(),
            'modelos' => collect(Auditoria::MODELOS)->map(fn ($label, $value) => compact('label', 'value'))->values(),
            'usuarios' => User::orderBy('name')->get(['id', 'name']),
        ]);
    }
}
