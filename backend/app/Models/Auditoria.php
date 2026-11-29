<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

class Auditoria extends Model
{
    public const UPDATED_AT = null;

    /** Nome amigável de cada model auditado (usado na descrição e nos filtros). */
    public const MODELOS = [
        Beneficiario::class => 'Beneficiário',
        Profissional::class => 'Profissional',
        Agendamento::class => 'Agendamento',
        AtendimentoRealizado::class => 'Atendimento',
        CestaBasicaEntregue::class => 'Cesta básica',
        Sala::class => 'Sala de aula',
        LancamentoFinanceiro::class => 'Lançamento financeiro',
        CategoriaFinanceira::class => 'Categoria financeira',
        User::class => 'Usuário',
    ];

    /** Campos que nunca devem ir para o log. */
    private const OCULTOS = ['password', 'remember_token', 'updated_at', 'created_at'];

    protected $fillable = [
        'user_id',
        'evento',
        'auditable_type',
        'auditable_id',
        'descricao',
        'valores_antigos',
        'valores_novos',
        'ip',
        'user_agent',
    ];

    protected $appends = ['modelo'];

    protected function casts(): array
    {
        return [
            'valores_antigos' => 'array',
            'valores_novos' => 'array',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function getModeloAttribute(): ?string
    {
        return self::MODELOS[$this->auditable_type] ?? ($this->auditable_type ? class_basename($this->auditable_type) : null);
    }

    /**
     * Registra um evento de auditoria. Nunca deve derrubar a operação principal.
     */
    public static function registrar(string $evento, ?Model $model = null, array $antigos = [], array $novos = [], ?string $descricao = null, ?int $userId = null): void
    {
        try {
            $request = app()->runningInConsole() && ! app()->runningUnitTests() ? null : request();

            static::create([
                'user_id' => $userId ?? auth()->id(),
                'evento' => $evento,
                'auditable_type' => $model ? $model::class : null,
                'auditable_id' => $model?->getKey(),
                'descricao' => Str::limit($descricao ?? self::descrever($model), 250),
                'valores_antigos' => Arr::except($antigos, self::OCULTOS) ?: null,
                'valores_novos' => Arr::except($novos, self::OCULTOS) ?: null,
                'ip' => $request?->ip(),
                'user_agent' => Str::limit((string) $request?->userAgent(), 250, ''),
            ]);
        } catch (\Throwable $e) {
            report($e);
        }
    }

    private static function descrever(?Model $model): string
    {
        if (! $model) {
            return 'Sistema';
        }

        $nome = self::MODELOS[$model::class] ?? class_basename($model);
        $titulo = $model->getAttributes()['nome'] ?? $model->getAttributes()['nome_completo']
            ?? $model->getAttributes()['descricao'] ?? $model->getAttributes()['name'] ?? null;

        return trim("{$nome} #{$model->getKey()}".($titulo ? " — {$titulo}" : ''));
    }
}
