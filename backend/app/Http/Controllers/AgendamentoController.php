<?php

namespace App\Http\Controllers;

use App\Http\Requests\AgendamentoRequest;
use App\Models\Agendamento;
use App\Models\AtendimentoRealizado;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AgendamentoController extends Controller
{
    private const RELACOES = [
        'beneficiario:id,nome,cpf',
        'profissional:id,nome_completo',
        'areaAtendimento:id,nome_area',
        'tipoDeAtendimento:id,nome',
    ];

    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'status' => ['nullable', Rule::in(['pendente', 'cancelado', 'realizado', 'todos'])],
        ]);

        $status = $request->input('status', Agendamento::STATUS_PENDENTE);

        $agendamentos = Agendamento::query()
            ->with(self::RELACOES)
            ->when($status !== 'todos', fn ($q) => $q->where('status_agendamento', $status))
            ->when($request->filled('profissional_id'), fn ($q) => $q->where('profissional_id', $request->integer('profissional_id')))
            ->when($request->filled('beneficiario_id'), fn ($q) => $q->where('beneficiario_id', $request->integer('beneficiario_id')))
            ->orderBy('data_hora_agendamento')
            ->get();

        return response()->json($agendamentos);
    }

    public function store(AgendamentoRequest $request): JsonResponse
    {
        $agendamento = Agendamento::create([
            ...$request->validated(),
            'status_agendamento' => Agendamento::STATUS_PENDENTE,
        ]);

        return response()->json($agendamento->load(self::RELACOES), 201);
    }

    public function show(Agendamento $agendamento): Agendamento
    {
        return $agendamento->load([...self::RELACOES, 'atendimentoRealizado']);
    }

    public function update(AgendamentoRequest $request, Agendamento $agendamento): Agendamento
    {
        $this->garantirPendente($agendamento);

        $agendamento->update($request->validated());

        return $agendamento->load(self::RELACOES);
    }

    /**
     * Marca o agendamento como realizado e gera o atendimento correspondente.
     */
    public function confirmar(Request $request, Agendamento $agendamento): JsonResponse
    {
        $this->garantirPendente($agendamento);

        $data = $request->validate([
            'descricao_atendimento' => ['nullable', 'string', 'max:2000'],
        ]);

        $atendimento = DB::transaction(function () use ($agendamento, $data) {
            $agendamento->update(['status_agendamento' => Agendamento::STATUS_REALIZADO]);

            return AtendimentoRealizado::create([
                'beneficiario_id' => $agendamento->beneficiario_id,
                'profissional_id' => $agendamento->profissional_id,
                'tipo_de_atendimento_id' => $agendamento->tipo_de_atendimento_id,
                'area_atendimento_id' => $agendamento->area_atendimento_id,
                'data_hora_atendimento' => $agendamento->data_hora_agendamento,
                'hora_registro' => $agendamento->hora_registro,
                'descricao_atendimento' => $data['descricao_atendimento'] ?? 'Atendimento realizado conforme agendamento.',
                'agendamento_origem_id' => $agendamento->id,
            ]);
        });

        return response()->json([
            'message' => 'Agendamento confirmado e atendimento registrado.',
            'atendimento' => $atendimento,
        ]);
    }

    public function cancelar(Agendamento $agendamento): JsonResponse
    {
        $this->garantirPendente($agendamento);

        $agendamento->update(['status_agendamento' => Agendamento::STATUS_CANCELADO]);

        return response()->json(['message' => 'Agendamento cancelado com sucesso.']);
    }

    public function destroy(Agendamento $agendamento): JsonResponse
    {
        $agendamento->delete();

        return response()->json(['message' => 'Agendamento excluído com sucesso.']);
    }

    public function prontuario(Agendamento $agendamento): Response
    {
        $agendamento->load('beneficiario', 'profissional', 'areaAtendimento');

        return Pdf::loadView('pdf.prontuario.prontuario', compact('agendamento'))
            ->download('prontuario-'.Str::slug($agendamento->beneficiario->nome).'.pdf');
    }

    private function garantirPendente(Agendamento $agendamento): void
    {
        if (! $agendamento->isPendente()) {
            throw ValidationException::withMessages([
                'status_agendamento' => 'Apenas agendamentos pendentes podem ser alterados.',
            ]);
        }
    }
}
