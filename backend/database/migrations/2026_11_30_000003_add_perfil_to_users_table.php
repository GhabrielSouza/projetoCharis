<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->enum('perfil', ['admin', 'secretario', 'tesoureiro'])->default('secretario')->after('email');
            $table->boolean('ativo')->default(true)->after('perfil');
        });

        // Usuários que já existiam tinham acesso total: viram administradores para ninguém ficar trancado.
        DB::table('users')->update(['perfil' => 'admin']);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['perfil', 'ativo']);
        });
    }
};
