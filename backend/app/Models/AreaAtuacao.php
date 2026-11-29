<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AreaAtuacao extends Model
{
    use HasFactory;

    protected $table = 'areas_atuacao';

    protected $fillable = ['nome_area'];

    public function profissionais(): HasMany
    {
        return $this->hasMany(Profissional::class, 'area_atuacao_id');
    }

    public function agendamentos(): HasMany
    {
        return $this->hasMany(Agendamento::class, 'area_atendimento_id');
    }

    public function atendimentosRealizados(): HasMany
    {
        return $this->hasMany(AtendimentoRealizado::class, 'area_atendimento_id');
    }
}
