<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AtendimentoRequest extends FormRequest
{
    public function rules(): array
    {
        $id = $this->route('atendimento')?->id;

        return [
            'beneficiario_id' => ['required', 'exists:beneficiarios,id'],
            'profissional_id' => ['required', 'exists:profissionais,id'],
            'tipo_de_atendimento_id' => ['required', 'exists:tipo_de_atendimento,id'],
            'area_atendimento_id' => ['required', 'exists:areas_atuacao,id'],
            'data_hora_atendimento' => ['required', 'date', 'before_or_equal:now'],
            'hora_registro' => ['required', 'date_format:H:i'],
            'descricao_atendimento' => ['required', 'string', 'max:2000'],
            'agendamento_origem_id' => [
                'nullable',
                'exists:agendamentos,id',
                Rule::unique('atendimentos_realizados', 'agendamento_origem_id')->ignore($id),
            ],
        ];
    }

    public function attributes(): array
    {
        return [
            'beneficiario_id' => 'beneficiário',
            'profissional_id' => 'profissional',
            'tipo_de_atendimento_id' => 'tipo de atendimento',
            'area_atendimento_id' => 'área de atendimento',
            'data_hora_atendimento' => 'data e hora do atendimento',
            'hora_registro' => 'hora do registro',
            'descricao_atendimento' => 'descrição do atendimento',
            'agendamento_origem_id' => 'agendamento de origem',
        ];
    }

    public function messages(): array
    {
        return [
            'agendamento_origem_id.unique' => 'O agendamento selecionado já possui um atendimento realizado associado.',
            'data_hora_atendimento.before_or_equal' => 'A data e hora do atendimento não podem ser futuras.',
        ];
    }
}
