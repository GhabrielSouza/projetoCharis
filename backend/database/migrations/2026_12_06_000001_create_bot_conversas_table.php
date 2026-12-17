<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bot_conversas', function (Blueprint $table) {
            $table->id();
            $table->string('telefone', 20)->unique();
            $table->string('etapa', 30)->default('inicio');
            $table->json('dados')->nullable();
            $table->unsignedTinyInteger('tentativas')->default(0);
            $table->string('ultima_mensagem_id')->nullable();
            $table->timestamp('ultima_interacao')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bot_conversas');
    }
};
