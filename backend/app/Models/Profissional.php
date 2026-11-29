<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Profissional extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    public const PERFIS = ['Médico', 'Enfermeiro', 'Psicólogo', 'Assistente Social', 'Outro'];

    protected $table = 'profissionais';

    protected $fillable = [
        'nome_completo',
        'data_nascimento',
        'sexo',
        'cpf',
        'telefone',
        'email',
        'numero_registro',
        'area_atuacao_id',
        'perfil',
        'observacoes',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'data_nascimento' => 'date:Y-m-d',
        ];
    }

    public function areaAtuacao(): BelongsTo
    {
        return $this->belongsTo(AreaAtuacao::class, 'area_atuacao_id');
    }

    public function agendamentos(): HasMany
    {
        return $this->hasMany(Agendamento::class);
    }

    public function atendimentosRealizados(): HasMany
    {
        return $this->hasMany(AtendimentoRealizado::class);
    }

    public function salas(): HasMany
    {
        return $this->hasMany(Sala::class);
    }
}
