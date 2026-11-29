<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Na versão antiga, "confirmar" um agendamento gravava status_agendamento = 'confirmado',
 * enquanto registrar um atendimento a partir dele gravava 'realizado'. Os dois significam
 * a mesma coisa; a API passa a usar apenas 'realizado'.
 */
return new class extends Migration {
    public function up(): void
    {
        DB::table('agendamentos')
            ->where('status_agendamento', 'confirmado')
            ->update(['status_agendamento' => 'realizado', 'agendamento' => 'Realizado']);
    }

    public function down(): void
    {
        // Não reversível: não há como distinguir os registros originalmente 'confirmado'.
    }
};
