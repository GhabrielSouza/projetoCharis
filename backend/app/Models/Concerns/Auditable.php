<?php

namespace App\Models\Concerns;

use App\Models\Auditoria;
use Illuminate\Database\Eloquent\Model;

/**
 * Registra automaticamente na auditoria toda criação, alteração e exclusão do model.
 */
trait Auditable
{
    public static function bootAuditable(): void
    {
        static::created(fn (Model $model) => Auditoria::registrar('criado', $model, [], $model->getAttributes()));

        static::updated(function (Model $model) {
            $novos = $model->getChanges();
            unset($novos['updated_at']);

            if ($novos === []) {
                return;
            }

            $antigos = array_intersect_key($model->getRawOriginal(), $novos);
            Auditoria::registrar('atualizado', $model, $antigos, $novos);
        });

        static::deleted(fn (Model $model) => Auditoria::registrar('excluido', $model, $model->getAttributes(), []));

        if (method_exists(static::class, 'restored')) {
            static::restored(fn (Model $model) => Auditoria::registrar('restaurado', $model));
        }
    }
}
