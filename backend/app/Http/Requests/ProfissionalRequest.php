<?php

namespace App\Http\Requests;

use App\Models\Profissional;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfissionalRequest extends FormRequest
{
    public function rules(): array
    {
        $id = $this->route('profissional')?->id;

        return [
            'nome_completo' => ['required', 'string', 'max:255'],
            'data_nascimento' => ['required', 'date', 'before_or_equal:today'],
            'sexo' => ['required', 'string', 'max:10'],
            'cpf' => ['required', 'string', 'max:14', Rule::unique('profissionais', 'cpf')->ignore($id)],
            'telefone' => ['required', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255'],
            'numero_registro' => ['required', 'string', 'max:255'],
            'area_atuacao_id' => ['required', 'exists:areas_atuacao,id'],
            'perfil' => ['required', Rule::in(Profissional::PERFIS)],
            'observacoes' => ['nullable', 'string'],
            'status' => ['sometimes', Rule::in(['ativo', 'inativo'])],
        ];
    }

    public function attributes(): array
    {
        return [
            'nome_completo' => 'nome completo',
            'data_nascimento' => 'data de nascimento',
            'cpf' => 'CPF',
            'numero_registro' => 'número de registro',
            'area_atuacao_id' => 'área de atuação',
        ];
    }

    public function messages(): array
    {
        return [
            'cpf.unique' => 'O CPF informado já está cadastrado.',
        ];
    }
}
