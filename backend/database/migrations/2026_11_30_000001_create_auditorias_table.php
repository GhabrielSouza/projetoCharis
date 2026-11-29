<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('auditorias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('evento', 40);                 // criado, atualizado, excluido, login, ...
            $table->string('auditable_type')->nullable(); // classe do model afetado
            $table->unsignedBigInteger('auditable_id')->nullable();
            $table->string('descricao');                  // texto legível: "Beneficiário #3 — Maria"
            $table->json('valores_antigos')->nullable();
            $table->json('valores_novos')->nullable();
            $table->string('ip', 45)->nullable();
            $table->string('user_agent')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['auditable_type', 'auditable_id']);
            $table->index('evento');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('auditorias');
    }
};
