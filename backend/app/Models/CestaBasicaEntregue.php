<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CestaBasicaEntregue extends Model
{
    use Auditable, HasFactory;

    protected $table = 'cestas_basicas_entregues';

    protected $fillable = [
        'beneficiario_id',
        'data_entrega',
        'quantidade',
        'observacoes',
    ];

    protected function casts(): array
    {
        return [
            'data_entrega' => 'date:Y-m-d',
            'quantidade' => 'integer',
        ];
    }

    public function beneficiario(): BelongsTo
    {
        return $this->belongsTo(Beneficiario::class);
    }
}
