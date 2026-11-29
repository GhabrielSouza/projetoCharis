<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SalaRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'nome' => ['required', 'string', 'max:255'],
            'descricao' => ['nullable', 'string'],
            'profissional_id' => ['required', 'exists:profissionais,id'],
        ];
    }

    public function attributes(): array
    {
        return [
            'descricao' => 'descrição',
            'profissional_id' => 'profissional',
        ];
    }
}
