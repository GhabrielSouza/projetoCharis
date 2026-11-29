<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notificacao extends Model
{
    protected $table = 'notificacoes';

    protected $fillable = [
        'tipo',
        'titulo',
        'dados',
        'user_id',
        'data_leitura',
    ];

    protected function casts(): array
    {
        return [
            'dados' => 'array',
            'data_leitura' => 'datetime',
        ];
    }

    public function scopeNaoLidas(Builder $query): void
    {
        $query->whereNull('data_leitura');
    }

    public function destinatario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
