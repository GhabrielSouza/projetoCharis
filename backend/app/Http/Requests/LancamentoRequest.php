<?php

namespace App\Http\Requests;

use App\Models\LancamentoFinanceiro;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LancamentoRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'tipo' => ['required', Rule::in(['receita', 'despesa'])],
            'descricao' => ['required', 'string', 'max:255'],
            'valor' => ['required', 'numeric', 'gt:0', 'max:9999999999.99'],
            // A categoria precisa ser do mesmo tipo do lançamento.
            'categoria_financeira_id' => [
                'required',
                Rule::exists('categorias_financeiras', 'id')->where('tipo', $this->input('tipo')),
            ],
            'data_lancamento' => ['required', 'date'],
            'data_vencimento' => ['nullable', 'date'],
            'status' => ['required', Rule::in(['pendente', 'pago', 'cancelado'])],
            'data_pagamento' => ['nullable', 'required_if:status,pago', 'date', 'before_or_equal:today'],
            'forma_pagamento' => ['nullable', Rule::in(LancamentoFinanceiro::FORMAS_PAGAMENTO)],
            'favorecido' => ['nullable', 'string', 'max:255'],
            'documento' => ['nullable', 'string', 'max:100'],
            'observacoes' => ['nullable', 'string'],
        ];
    }

    public function attributes(): array
    {
        return [
            'descricao' => 'descrição',
            'categoria_financeira_id' => 'categoria',
            'data_lancamento' => 'data de competência',
            'data_vencimento' => 'vencimento',
            'data_pagamento' => 'data de pagamento',
            'forma_pagamento' => 'forma de pagamento',
        ];
    }

    public function messages(): array
    {
        return [
            'categoria_financeira_id.exists' => 'Selecione uma categoria do mesmo tipo do lançamento.',
            'data_pagamento.required_if' => 'Informe a data de pagamento para lançamentos pagos.',
            'valor.gt' => 'O valor deve ser maior que zero.',
        ];
    }

    /** Pagamento só faz sentido em lançamentos pagos. */
    public function validated($key = null, $default = null): mixed
    {
        $dados = parent::validated($key, $default);

        if ($key === null && ($dados['status'] ?? null) !== 'pago') {
            $dados['data_pagamento'] = null;
        }

        return $dados;
    }
}
