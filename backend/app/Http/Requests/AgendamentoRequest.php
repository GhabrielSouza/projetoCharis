<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AgendamentoRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'beneficiario_id' => ['required', 'exists:beneficiarios,id'],
            'profissional_id' => ['required', 'exists:profissionais,id'],
            'tipo_de_atendimento_id' => ['required', 'exists:tipo_de_atendimento,id'],
            'area_atendimento_id' => ['required', 'exists:areas_atuacao,id'],
            'data_hora_agendamento' => ['required', 'date', 'after_or_equal:today'],
            'hora_registro' => ['required', 'date_format:H:i'],
            'observacoes_agendamento' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function attributes(): array
    {
        return [
            'beneficiario_id' => 'beneficiário',
            'profissional_id' => 'profissional',
            'tipo_de_atendimento_id' => 'tipo de atendimento',
            'area_atendimento_id' => 'área de atendimento',
            'data_hora_agendamento' => 'data do agendamento',
            'hora_registro' => 'horário',
            'observacoes_agendamento' => 'observações',
        ];
    }

    public function messages(): array
    {
        return [
            'data_hora_agendamento.after_or_equal' => 'A data do agendamento deve ser igual ou posterior à data atual.',
        ];
    }
}
