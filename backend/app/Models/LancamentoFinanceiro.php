<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class LancamentoFinanceiro extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    public const FORMAS_PAGAMENTO = ['Dinheiro', 'PIX', 'Transferência', 'Boleto', 'Cartão de débito', 'Cartão de crédito', 'Cheque'];

    protected $table = 'lancamentos_financeiros';

    protected $fillable = [
        'tipo',
        'descricao',
        'valor',
        'categoria_financeira_id',
        'data_lancamento',
        'data_vencimento',
        'data_pagamento',
        'status',
        'forma_pagamento',
        'favorecido',
        'documento',
        'observacoes',
        'user_id',
    ];

    protected $appends = ['vencido'];

    protected function casts(): array
    {
        return [
            'valor' => 'decimal:2',
            'data_lancamento' => 'date:Y-m-d',
            'data_vencimento' => 'date:Y-m-d',
            'data_pagamento' => 'date:Y-m-d',
        ];
    }

    /** Pendente com vencimento já passado. */
    public function getVencidoAttribute(): bool
    {
        return $this->status === 'pendente'
            && $this->data_vencimento !== null
            && $this->data_vencimento->lt(today());
    }

    public function scopeVencidos(Builder $query): void
    {
        $query->where('status', 'pendente')->whereDate('data_vencimento', '<', today());
    }

    public function categoria(): BelongsTo
    {
        return $this->belongsTo(CategoriaFinanceira::class, 'categoria_financeira_id');
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
