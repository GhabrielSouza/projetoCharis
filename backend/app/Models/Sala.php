<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Sala extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected $table = 'salas';

    protected $fillable = [
        'nome',
        'descricao',
        'profissional_id',
    ];

    public function profissional(): BelongsTo
    {
        return $this->belongsTo(Profissional::class);
    }

    public function alunos(): BelongsToMany
    {
        return $this->belongsToMany(Beneficiario::class, 'sala_beneficiario', 'sala_id', 'beneficiario_id')
            ->withTimestamps();
    }
}
