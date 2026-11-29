<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use Auditable, HasApiTokens, HasFactory, Notifiable;

    public const ADMIN = 'admin';
    public const SECRETARIO = 'secretario';
    public const TESOUREIRO = 'tesoureiro';
    public const PERFIS = [self::ADMIN, self::SECRETARIO, self::TESOUREIRO];

    protected $fillable = [
        'name',
        'email',
        'password',
        'perfil',
        'ativo',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $attributes = [
        'perfil' => self::SECRETARIO,
        'ativo' => true,
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'ativo' => 'boolean',
        ];
    }

    /** Administrador passa em qualquer verificação de perfil. */
    public function temPerfil(string ...$perfis): bool
    {
        return $this->ativo && ($this->perfil === self::ADMIN || in_array($this->perfil, $perfis, true));
    }

    public function notificacoes(): HasMany
    {
        return $this->hasMany(Notificacao::class);
    }
}
