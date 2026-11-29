<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TipoDeAtendimento extends Model
{
    protected $table = 'tipo_de_atendimento';

    protected $fillable = ['nome'];

    public function atendimentosRealizados(): HasMany
    {
        return $this->hasMany(AtendimentoRealizado::class, 'tipo_de_atendimento_id');
    }

    public function agendamentos(): HasMany
    {
        return $this->hasMany(Agendamento::class, 'tipo_de_atendimento_id');
    }
}
