<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Beneficiario extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected $fillable = [
        'nome',
        'data_nascimento',
        'sexo',
        'cpf',
        'email',
        'telefone',
        'endereco_logradouro',
        'endereco_numero',
        'endereco_complemento',
        'endereco_bairro',
        'cidade_id',
        'cep',
        'escolaridade',
        'ocupacao',
        'cadunico',
        'limitacoes',
        'outras_limitacoes',
        'status',
        'observacoes',
    ];

    protected function casts(): array
    {
        return [
            'limitacoes' => 'array',
            'data_nascimento' => 'date:Y-m-d',
        ];
    }

    public function cidade(): BelongsTo
    {
        return $this->belongsTo(Cidade::class);
    }

    public function agendamentos(): HasMany
    {
        return $this->hasMany(Agendamento::class);
    }

    public function atendimentosRealizados(): HasMany
    {
        return $this->hasMany(AtendimentoRealizado::class);
    }

    public function cestasBasicasEntregues(): HasMany
    {
        return $this->hasMany(CestaBasicaEntregue::class);
    }

    public function salas(): BelongsToMany
    {
        return $this->belongsToMany(Sala::class, 'sala_beneficiario', 'beneficiario_id', 'sala_id')
            ->withTimestamps();
    }
}
