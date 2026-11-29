<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BeneficiarioRequest extends FormRequest
{
    public const LIMITACOES = ['Cognitiva', 'Locomoção', 'Visão', 'Audição'];

    public function rules(): array
    {
        $id = $this->route('beneficiario')?->id;

        return [
            'nome' => ['required', 'string', 'max:255'],
            'cpf' => ['required', 'string', 'max:14', Rule::unique('beneficiarios', 'cpf')->ignore($id)],
            'email' => ['nullable', 'email', 'max:100', Rule::unique('beneficiarios', 'email')->ignore($id)],
            'sexo' => ['required', 'string', 'max:10'],
            'data_nascimento' => ['required', 'date', 'before_or_equal:today'],
            'telefone' => ['nullable', 'string', 'max:20'],
            'escolaridade' => ['nullable', 'string', 'max:255'],
            'ocupacao' => ['nullable', 'string', 'max:255'],
            'cadunico' => ['nullable', 'string', 'max:255'],
            'limitacoes' => ['nullable', 'array'],
            'limitacoes.*' => ['string', Rule::in(self::LIMITACOES)],
            'outras_limitacoes' => ['nullable', 'string', 'max:255'],
            'observacoes' => ['nullable', 'string'],
            'endereco_logradouro' => ['required', 'string', 'max:255'],
            'endereco_numero' => ['required', 'string', 'max:20'],
            'endereco_complemento' => ['nullable', 'string', 'max:100'],
            'endereco_bairro' => ['required', 'string', 'max:100'],
            'cidade_id' => ['required', 'exists:cidades,id'],
            'cep' => ['required', 'string', 'max:10'],
            'status' => ['sometimes', Rule::in(['ativo', 'inativo', 'pendente'])],
        ];
    }

    public function attributes(): array
    {
        return [
            'cpf' => 'CPF',
            'cep' => 'CEP',
            'cidade_id' => 'cidade',
            'data_nascimento' => 'data de nascimento',
            'endereco_logradouro' => 'logradouro',
            'endereco_numero' => 'número',
            'endereco_complemento' => 'complemento',
            'endereco_bairro' => 'bairro',
            'outras_limitacoes' => 'outras limitações',
            'cadunico' => 'CadÚnico',
        ];
    }

    public function messages(): array
    {
        return [
            'cpf.unique' => 'O CPF informado já está cadastrado.',
            'email.unique' => 'O e-mail informado já está cadastrado.',
        ];
    }
}
