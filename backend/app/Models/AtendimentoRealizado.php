<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class AtendimentoRealizado extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected $table = 'atendimentos_realizados';

    protected $fillable = [
        'beneficiario_id',
        'profissional_id',
        'tipo_de_atendimento_id',
        'area_atendimento_id',
        'data_hora_atendimento',
        'descricao_atendimento',
        'hora_registro',
        'agendamento_origem_id',
    ];

    protected function casts(): array
    {
        return [
            'data_hora_atendimento' => 'datetime:Y-m-d H:i:s',
        ];
    }

    public function beneficiario(): BelongsTo
    {
        return $this->belongsTo(Beneficiario::class);
    }

    public function profissional(): BelongsTo
    {
        return $this->belongsTo(Profissional::class);
    }

    public function areaAtendimento(): BelongsTo
    {
        return $this->belongsTo(AreaAtuacao::class, 'area_atendimento_id');
    }

    public function tipoDeAtendimento(): BelongsTo
    {
        return $this->belongsTo(TipoDeAtendimento::class, 'tipo_de_atendimento_id');
    }

    public function agendamentoOrigem(): BelongsTo
    {
        return $this->belongsTo(Agendamento::class, 'agendamento_origem_id');
    }
}
