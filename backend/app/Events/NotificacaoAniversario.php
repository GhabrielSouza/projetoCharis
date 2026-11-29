<?php

namespace App\Events;

use App\Models\Profissional;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class NotificacaoAniversario
{
    use Dispatchable, SerializesModels;

    public function __construct(public Profissional $profissional)
    {
    }
}
