<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Agendamento extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    public const STATUS_PENDENTE = 'pendente';
    public const STATUS_CANCELADO = 'cancelado';
    public const STATUS_REALIZADO = 'realizado';

    /** status_agendamento -> valor da coluna legada "agendamento" (enum). */
    private const LEGADO = [
        self::STATUS_PENDENTE => 'Agendado',
        self::STATUS_CANCELADO => 'Cancelado',
        self::STATUS_REALIZADO => 'Realizado',
    ];

    protected $fillable = [
        'beneficiario_id',
        'profissional_id',
        'tipo_de_atendimento_id',
        'area_atendimento_id',
        'data_hora_agendamento',
        'hora_registro',
        'observacoes_agendamento',
        'status_agendamento',
    ];

    protected $hidden = ['agendamento'];

    protected function casts(): array
    {
        return [
            'data_hora_agendamento' => 'datetime:Y-m-d H:i:s',
        ];
    }

    protected static function booted(): void
    {
        // Mantém a coluna legada "agendamento" sincronizada com status_agendamento.
        static::saving(function (Agendamento $agendamento) {
            $agendamento->status_agendamento ??= self::STATUS_PENDENTE;
            $agendamento->agendamento = self::LEGADO[$agendamento->status_agendamento] ?? 'Agendado';
        });
    }

    public function isPendente(): bool
    {
        return $this->status_agendamento === self::STATUS_PENDENTE;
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

    public function atendimentoRealizado(): HasOne
    {
        return $this->hasOne(AtendimentoRealizado::class, 'agendamento_origem_id');
    }
}
