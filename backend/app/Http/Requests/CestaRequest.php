<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CestaRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'beneficiario_id' => ['required', 'exists:beneficiarios,id'],
            'data_entrega' => ['required', 'date'],
            'quantidade' => ['required', 'integer', 'min:1'],
            'observacoes' => ['nullable', 'string'],
        ];
    }

    public function attributes(): array
    {
        return [
            'beneficiario_id' => 'beneficiário',
            'data_entrega' => 'data de entrega',
            'observacoes' => 'observações',
        ];
    }
}
