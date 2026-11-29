<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('categorias_financeiras', function (Blueprint $table) {
            $table->id();
            $table->string('nome', 100);
            $table->enum('tipo', ['receita', 'despesa']);
            $table->boolean('ativo')->default(true);
            $table->timestamps();

            $table->unique(['nome', 'tipo']);
        });

        Schema::create('lancamentos_financeiros', function (Blueprint $table) {
            $table->id();
            $table->enum('tipo', ['receita', 'despesa']);
            $table->string('descricao');
            $table->decimal('valor', 12, 2);
            $table->foreignId('categoria_financeira_id')->constrained('categorias_financeiras')->restrictOnDelete();
            $table->date('data_lancamento');              // competência
            $table->date('data_vencimento')->nullable();
            $table->date('data_pagamento')->nullable();
            $table->enum('status', ['pendente', 'pago', 'cancelado'])->default('pendente');
            $table->string('forma_pagamento', 30)->nullable();
            $table->string('favorecido')->nullable();     // doador, fornecedor, prestador...
            $table->string('documento', 100)->nullable(); // nº da nota, recibo, comprovante
            $table->text('observacoes')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['tipo', 'status']);
            $table->index('data_lancamento');
            $table->index('data_pagamento');
        });

        // Categorias iniciais (podem ser editadas pela tela).
        $agora = now();
        $categorias = [
            'receita' => ['Doações', 'Dízimos e ofertas', 'Eventos e bazares', 'Convênios e subvenções', 'Outras receitas'],
            'despesa' => ['Alimentação e cestas básicas', 'Material de consumo', 'Honorários e serviços', 'Água, luz e internet', 'Aluguel', 'Manutenção', 'Transporte', 'Outras despesas'],
        ];
        foreach ($categorias as $tipo => $nomes) {
            DB::table('categorias_financeiras')->insert(array_map(
                fn ($nome) => ['nome' => $nome, 'tipo' => $tipo, 'ativo' => true, 'created_at' => $agora, 'updated_at' => $agora],
                $nomes
            ));
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('lancamentos_financeiros');
        Schema::dropIfExists('categorias_financeiras');
    }
};
