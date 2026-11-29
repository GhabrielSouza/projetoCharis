<?php

use App\Events\NotificacaoAniversario;
use App\Models\Profissional;
use Illuminate\Support\Facades\Schedule;

// Todo dia às 07:00 avisa os usuários sobre aniversariantes entre os profissionais.
Schedule::call(function () {
    Profissional::whereMonth('data_nascimento', now()->month)
        ->whereDay('data_nascimento', now()->day)
        ->each(fn (Profissional $profissional) => NotificacaoAniversario::dispatch($profissional));
})->dailyAt('07:00')->name('notificar-aniversariantes')->withoutOverlapping();
