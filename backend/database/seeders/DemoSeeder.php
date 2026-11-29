<?php

namespace Database\Seeders;

use App\Events\NotificacaoAniversario;
use App\Models\Agendamento;
use App\Models\AreaAtuacao;
use App\Models\AtendimentoRealizado;
use App\Models\Auditoria;
use App\Models\Beneficiario;
use App\Models\CategoriaFinanceira;
use App\Models\CestaBasicaEntregue;
use App\Models\Cidade;
use App\Models\LancamentoFinanceiro;
use App\Models\Notificacao;
use App\Models\Profissional;
use App\Models\Sala;
use App\Models\TipoDeAtendimento;
use App\Models\User;
use Carbon\Carbon;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

/**
 * Dados FICTÍCIOS para testar todas as telas (não roda no DatabaseSeeder).
 *
 *   php artisan db:seed --class=DemoSeeder
 *
 * Gera ~14 meses de histórico: beneficiários, profissionais, agendamentos (pendentes, realizados,
 * cancelados), atendimentos, cestas, salas com alunos, lançamentos financeiros (pagos, pendentes,
 * vencidos, cancelados), notificações e a trilha de auditoria correspondente.
 */
class DemoSeeder extends Seeder
{
    private const SENHA = 'charis2026';

    private CarbonImmutable $hoje;
    private Collection $usuariosSecretaria;
    private User $tesoureiro;

    public function run(): void
    {
        if (Beneficiario::withTrashed()->exists() || LancamentoFinanceiro::withTrashed()->exists()) {
            $this->command?->warn('Já existem beneficiários ou lançamentos no banco. DemoSeeder não foi executado para não misturar dados.');

            return;
        }

        mt_srand(2026);
        fake()->seed(2026);
        $this->hoje = CarbonImmutable::now()->startOfDay();

        try {
            $this->usuarios();
            $profissionais = $this->profissionais();
            $beneficiarios = $this->beneficiarios();
            $this->atendimentosEAgendamentos($beneficiarios, $profissionais);
            $this->cestas($beneficiarios);
            $this->salas($beneficiarios, $profissionais);
            $this->financeiro();
            $this->notificacoes($profissionais);
            $this->acessos();
        } finally {
            Carbon::setTestNow();
            CarbonImmutable::setTestNow();
            Auth::forgetUser();
        }

        $this->command?->info('Dados de demonstração criados. Usuários de teste (senha "'.self::SENHA.'"): secretaria@charis.org, tesouraria@charis.org.');
    }

    // ------------------------------------------------------------------ usuários

    private function usuarios(): void
    {
        $this->em($this->hoje->subMonthsNoOverflow(14), User::where('perfil', 'admin')->first());

        $secretaria = User::firstOrCreate(['email' => 'secretaria@charis.org'], ['name' => 'Ana Paula Ribeiro', 'password' => self::SENHA, 'perfil' => 'secretario']);
        $voluntaria = User::firstOrCreate(['email' => 'voluntaria@charis.org'], ['name' => 'Débora Nunes', 'password' => self::SENHA, 'perfil' => 'secretario']);
        $this->tesoureiro = User::firstOrCreate(['email' => 'tesouraria@charis.org'], ['name' => 'João Batista Lima', 'password' => self::SENHA, 'perfil' => 'tesoureiro']);
        User::firstOrCreate(['email' => 'carlos.antigo@charis.org'], ['name' => 'Carlos Eduardo (ex-voluntário)', 'password' => self::SENHA, 'perfil' => 'secretario', 'ativo' => false]);

        $this->usuariosSecretaria = collect([$secretaria, $secretaria, $voluntaria, User::where('perfil', 'admin')->first()]);
    }

    // ------------------------------------------------------------------ profissionais

    private function profissionais(): Collection
    {
        $area = fn (string $nome) => AreaAtuacao::where('nome_area', $nome)->value('id');

        $lista = [
            ['Dra. Helena Moreira Costa', 'F', 'Médica', 'Médico', 'CRM-ES 12345'],
            ['Dr. Rafael Teixeira Pinto', 'M', 'Médica', 'Médico', 'CRM-ES 20871'],
            ['Juliana Ferraz Alves', 'F', 'Psicologia', 'Psicólogo', 'CRP 16/4521'],
            ['Marcos Vinícius Souza', 'M', 'Psicologia', 'Psicólogo', 'CRP 16/6630'],
            ['Patrícia Gomes Rocha', 'F', 'Assistência Social', 'Assistente Social', 'CRESS 17ª 3390'],
            ['Fernanda Lopes Cardoso', 'F', 'Enfermagem', 'Enfermeiro', 'COREN-ES 456789'],
            ['Ricardo Almeida Prado', 'M', 'Jurídica', 'Outro', 'OAB-ES 18.422'],
            ['Camila Duarte Freitas', 'F', 'Nutrição', 'Outro', 'CRN-4 15022'],
            ['Thiago Nascimento Reis', 'M', 'Fisioterapia', 'Outro', 'CREFITO-15 98765-F'],
            ['Luciana Barbosa Martins', 'F', 'Educação', 'Outro', 'Pedagoga'],
            ['Sérgio Antunes Vieira', 'M', 'Odontologia', 'Outro', 'CRO-ES 7788'],
        ];

        $profissionais = collect();
        foreach ($lista as $i => [$nome, $sexo, $areaNome, $perfil, $registro]) {
            $this->em($this->hoje->subMonthsNoOverflow(14)->addDays($i * 3));

            // A primeira faz aniversário hoje (gera notificação).
            $nascimento = $i === 0
                ? $this->hoje->subYears(41)
                : $this->hoje->subYears(mt_rand(26, 60))->subDays(mt_rand(0, 364));

            $profissionais->push(Profissional::create([
                'nome_completo' => $nome,
                'data_nascimento' => $nascimento->toDateString(),
                'sexo' => $sexo === 'F' ? 'Feminino' : 'Masculino',
                'cpf' => fake('pt_BR')->unique()->cpf(),
                'telefone' => fake('pt_BR')->numerify('(28) 9####-####'),
                'email' => Str::slug(preg_replace('/^Dra?\.\s/', '', $nome), '.').'@exemplo.org',
                'numero_registro' => $registro,
                'area_atuacao_id' => $area($areaNome) ?? AreaAtuacao::value('id'),
                'perfil' => $perfil,
                'status' => 'ativo',
                'observacoes' => $i === 6 ? 'Atende às quintas-feiras à tarde.' : null,
            ]));
        }

        // Um profissional que deixou o projeto.
        $this->em($this->hoje->subMonthsNoOverflow(3));
        $profissionais->last()->update(['status' => 'inativo', 'observacoes' => 'Encerrou o voluntariado em '.$this->hoje->subMonthsNoOverflow(3)->format('m/Y').'.']);

        return $profissionais;
    }

    // ------------------------------------------------------------------ beneficiários

    private function beneficiarios(): Collection
    {
        $faker = fake('pt_BR');
        $cidades = Cidade::whereHas('estado', fn ($q) => $q->where('sigla', 'ES'))->pluck('id');
        $cidadePrincipal = Cidade::where('nome', 'Alegre')->value('id') ?? $cidades->first();
        $bairros = ['Centro', 'Vila do Sul', 'Guararema', 'Clério Moulin', 'Santa Clara', 'Boa Vista', 'Nossa Senhora da Penha', 'Vila Alta', 'Bairro Novo', 'Zona Rural'];
        $escolaridades = ['Analfabeto', 'Fundamental Incompleto', 'Fundamental Incompleto', 'Fundamental Completo', 'Médio Incompleto', 'Médio Completo', 'Médio Completo', 'Superior Incompleto'];
        $ocupacoes = ['Do lar', 'Diarista', 'Trabalhador rural', 'Desempregado(a)', 'Aposentado(a)', 'Estudante', 'Pedreiro', 'Costureira', 'Vendedor(a) autônomo(a)', 'Catador(a) de recicláveis', 'Cuidador(a) de idosos'];
        $limitacoesPossiveis = ['Cognitiva', 'Locomoção', 'Visão', 'Audição'];

        $beneficiarios = collect();
        for ($i = 0; $i < 48; $i++) {
            $this->em($this->hoje->subMonthsNoOverflow(14)->addDays(intdiv($i * 400, 48) + mt_rand(0, 6)), $this->usuariosSecretaria->random());

            $feminino = mt_rand(1, 100) <= 58;
            $faixa = mt_rand(1, 100);
            $idade = $faixa <= 22 ? mt_rand(7, 17) : ($faixa <= 82 ? mt_rand(18, 59) : mt_rand(60, 88));
            $limitacoes = mt_rand(1, 100) <= 25 ? collect($limitacoesPossiveis)->random(mt_rand(1, 2))->values()->all() : [];

            $beneficiarios->push(Beneficiario::create([
                'nome' => $faker->firstName($feminino ? 'female' : 'male').' '.$faker->lastName().' '.$faker->lastName(),
                'data_nascimento' => $this->hoje->subYears($idade)->subDays(mt_rand(0, 364))->toDateString(),
                'sexo' => $feminino ? 'Feminino' : 'Masculino',
                'cpf' => $faker->unique()->cpf(),
                'email' => mt_rand(1, 100) <= 30 ? $faker->unique()->safeEmail() : null,
                'telefone' => mt_rand(1, 100) <= 85 ? $faker->numerify('(28) 9####-####') : null,
                'endereco_logradouro' => $faker->streetName(),
                'endereco_numero' => (string) mt_rand(1, 1500),
                'endereco_complemento' => mt_rand(1, 100) <= 20 ? 'Casa '.mt_rand(1, 4) : null,
                'endereco_bairro' => $bairros[array_rand($bairros)],
                'cidade_id' => mt_rand(1, 100) <= 70 ? $cidadePrincipal : $cidades->random(),
                'cep' => $faker->numerify('29500-###'),
                'escolaridade' => $idade < 18 ? 'Fundamental Incompleto' : $escolaridades[array_rand($escolaridades)],
                'ocupacao' => $idade < 18 ? 'Estudante' : ($idade >= 60 ? 'Aposentado(a)' : $ocupacoes[array_rand($ocupacoes)]),
                'cadunico' => mt_rand(1, 100) <= 70 ? $faker->numerify('###########') : null,
                'limitacoes' => $limitacoes,
                'outras_limitacoes' => mt_rand(1, 100) <= 6 ? 'Diabetes, usa insulina' : null,
                'status' => 'pendente',
                'observacoes' => mt_rand(1, 100) <= 15 ? 'Família com '.mt_rand(3, 7).' pessoas na mesma residência.' : null,
            ]));
        }

        // Cadastro aprovado alguns dias depois (gera "alteração" na auditoria); alguns ficam pendentes ou inativos.
        foreach ($beneficiarios as $i => $b) {
            $this->em(CarbonImmutable::parse($b->created_at)->addDays(mt_rand(1, 10)), $this->usuariosSecretaria->random());
            $status = $i >= 44 ? 'pendente' : ($i % 11 === 5 ? 'inativo' : 'ativo');
            if ($status !== 'pendente' && CarbonImmutable::parse($b->created_at)->addDays(10)->lt($this->hoje)) {
                $b->update(['status' => $status]);
            }
        }

        // Um cadastro duplicado foi excluído.
        $this->em($this->hoje->subMonthsNoOverflow(5), $this->usuariosSecretaria->first());
        $duplicado = Beneficiario::create([...$beneficiarios[3]->only(['nome', 'data_nascimento', 'sexo', 'endereco_logradouro', 'endereco_numero', 'endereco_bairro', 'cidade_id', 'cep']), 'cpf' => fake('pt_BR')->unique()->cpf(), 'status' => 'pendente']);
        $this->em($this->hoje->subMonthsNoOverflow(5)->addHours(2), $this->usuariosSecretaria->first());
        $duplicado->delete();

        return $beneficiarios;
    }

    // ------------------------------------------------------------------ atendimentos / agendamentos

    private function atendimentosEAgendamentos(Collection $beneficiarios, Collection $profissionais): void
    {
        $ativos = $beneficiarios->filter(fn ($b) => $b->status !== 'pendente')->values();
        $atendem = $profissionais->filter(fn ($p) => $p->area_atuacao_id && ! in_array($p->nome_completo, ['Luciana Barbosa Martins'], true))->values();
        $tipos = TipoDeAtendimento::pluck('id', 'nome');
        $tiposPorArea = [
            'Médica' => ['Consulta Inicial', 'Retorno', 'Exame', 'Procediento médico'],
            'Psicologia' => ['Consulta de Psicologia', 'Acompanhamento Psicológico', 'Avaliação Psicológica', 'Terapia Familiar', 'Intervenção em Crise'],
            'Assistência Social' => ['Consulta Inicial', 'Acompanhamento Regular', 'Orientação Profissional'],
            'Enfermagem' => ['Acompanhamento Regular', 'Exame', 'Exame Laboratorial'],
            'Jurídica' => ['Orientação Jurídica'],
            'Nutrição' => ['Consulta de Nutrição', 'Retorno'],
            'Fisioterapia' => ['Sessão de Fisioterapia', 'Retorno'],
            'Odontologia' => ['Consulta Inicial', 'Retorno'],
        ];
        $descricoes = [
            'Paciente relatou melhora dos sintomas. Mantida a conduta e orientado retorno.',
            'Primeiro atendimento. Realizada escuta e levantamento das necessidades da família.',
            'Aferição de pressão e glicemia; valores dentro do esperado.',
            'Encaminhado(a) para a rede municipal de saúde para exames complementares.',
            'Orientação sobre acesso a benefícios (BPC/Bolsa Família) e documentação necessária.',
            'Sessão com foco em ansiedade; trabalhadas técnicas de respiração.',
            'Avaliação nutricional realizada e entregue plano alimentar adaptado à cesta básica.',
            'Exercícios de fortalecimento e alongamento; evolução positiva.',
            'Orientação jurídica sobre pensão alimentícia. Agendado retorno com documentos.',
            'Atendimento de retorno; família segue em acompanhamento.',
        ];
        $areaNome = AreaAtuacao::pluck('nome_area', 'id');
        $horarios = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];

        $tipoPara = function (Profissional $p) use ($tiposPorArea, $tipos, $areaNome) {
            $nomes = $tiposPorArea[$areaNome[$p->area_atuacao_id] ?? ''] ?? ['Consulta Inicial', 'Retorno'];

            return $tipos[$nomes[array_rand($nomes)]] ?? $tipos->first();
        };

        $dados = function (Beneficiario $b, Profissional $p, CarbonImmutable $quando) use ($tipoPara) {
            return [
                'beneficiario_id' => $b->id,
                'profissional_id' => $p->id,
                'tipo_de_atendimento_id' => $tipoPara($p),
                'area_atendimento_id' => $p->area_atuacao_id,
                'hora_registro' => $quando->format('H:i'),
            ];
        };

        $quandoNoDia = function (CarbonImmutable $dia) use ($horarios) {
            // Atende de segunda a sexta.
            while ($dia->isWeekend()) {
                $dia = $dia->addDay();
            }
            [$h, $m] = explode(':', $horarios[array_rand($horarios)]);

            return $dia->setTime((int) $h, (int) $m);
        };

        // Histórico: ~14 meses, crescendo ao longo do tempo.
        for ($mes = 13; $mes >= 0; $mes--) {
            $inicio = $this->hoje->subMonthsNoOverflow($mes)->startOfMonth();
            $quantidade = 12 + (13 - $mes) * 2 + mt_rand(0, 6);

            for ($k = 0; $k < $quantidade; $k++) {
                $quando = $quandoNoDia($inicio->addDays(mt_rand(0, $inicio->daysInMonth - 1)));
                if ($quando->gte($this->hoje)) {
                    continue;
                }
                $candidatos = $ativos->filter(fn ($x) => CarbonImmutable::parse($x->created_at)->lt($quando));
                if ($candidatos->isEmpty()) {
                    continue;
                }
                $b = $candidatos->random();
                $p = $atendem->random();
                $secretaria = $this->usuariosSecretaria->random();

                $viaAgendamento = mt_rand(1, 100) <= 55;
                $agendamento = null;
                if ($viaAgendamento) {
                    $this->em($quando->subDays(mt_rand(3, 15))->setTime(mt_rand(8, 17), mt_rand(0, 59)), $secretaria);
                    $agendamento = Agendamento::create([...$dados($b, $p, $quando), 'data_hora_agendamento' => $quando->toDateTimeString(), 'status_agendamento' => 'pendente', 'observacoes_agendamento' => mt_rand(1, 100) <= 25 ? 'Trazer exames anteriores.' : null]);

                    // ~12% dos agendamentos foram cancelados.
                    if (mt_rand(1, 100) <= 12) {
                        $this->em($quando->subDays(mt_rand(0, 2))->setTime(mt_rand(8, 11), 0), $secretaria);
                        $agendamento->update(['status_agendamento' => 'cancelado']);
                        continue;
                    }
                }

                $this->em($quando->addMinutes(mt_rand(40, 90)), $secretaria);
                $atendimento = AtendimentoRealizado::create([
                    ...($agendamento ? $agendamento->only(['beneficiario_id', 'profissional_id', 'tipo_de_atendimento_id', 'area_atendimento_id', 'hora_registro']) : $dados($b, $p, $quando)),
                    'data_hora_atendimento' => $quando->toDateTimeString(),
                    'descricao_atendimento' => $descricoes[array_rand($descricoes)],
                    'agendamento_origem_id' => $agendamento?->id,
                ]);
                $agendamento?->update(['status_agendamento' => 'realizado']);

                // Alguns registros foram corrigidos depois.
                if (mt_rand(1, 100) <= 4) {
                    $this->em($quando->addDays(1)->setTime(9, 15), $secretaria);
                    $atendimento->update(['descricao_atendimento' => $atendimento->descricao_atendimento.' (Correção: incluída orientação de retorno em 30 dias.)']);
                }
            }
        }

        // Agenda futura (pendentes) nas próximas 3 semanas, incluindo hoje.
        for ($k = 0; $k < 18; $k++) {
            $quando = $quandoNoDia($this->hoje->addDays(mt_rand(0, 21)));
            $this->em($this->hoje->subDays(mt_rand(1, 10))->setTime(mt_rand(8, 17), mt_rand(0, 59)), $this->usuariosSecretaria->random());
            Agendamento::create([...$dados($ativos->random(), $atendem->random(), $quando), 'data_hora_agendamento' => $quando->toDateTimeString(), 'status_agendamento' => 'pendente', 'observacoes_agendamento' => mt_rand(1, 100) <= 30 ? 'Confirmar presença por telefone na véspera.' : null]);
        }

        // Um futuro já cancelado.
        $this->em($this->hoje->subDay()->setTime(10, 0), $this->usuariosSecretaria->first());
        Agendamento::where('status_agendamento', 'pendente')->latest('id')->first()?->update(['status_agendamento' => 'cancelado']);
    }

    // ------------------------------------------------------------------ cestas

    private function cestas(Collection $beneficiarios): void
    {
        $familias = $beneficiarios->filter(fn ($b) => $b->status === 'ativo' && $b->cadunico)->values();

        for ($mes = 13; $mes >= 0; $mes--) {
            // Entrega mensal na segunda sexta-feira do mês.
            $dia = $this->hoje->subMonthsNoOverflow($mes)->startOfMonth()->next(Carbon::FRIDAY)->addWeek()->setTime(9, 0);
            if ($dia->gt($this->hoje)) {
                continue;
            }
            $quantas = min($familias->count(), 8 + (13 - $mes) + mt_rand(0, 4));
            foreach ($familias->random($quantas) as $b) {
                if (CarbonImmutable::parse($b->created_at)->gt($dia)) {
                    continue;
                }
                $this->em($dia->addMinutes(mt_rand(0, 180)), $this->usuariosSecretaria->random());
                CestaBasicaEntregue::create([
                    'beneficiario_id' => $b->id,
                    'data_entrega' => $dia->toDateString(),
                    'quantidade' => mt_rand(1, 100) <= 75 ? 1 : 2,
                    'observacoes' => mt_rand(1, 100) <= 10 ? 'Retirada por familiar autorizado.' : null,
                ]);
            }
        }

        // Entrega emergencial.
        $this->em($this->hoje->subDays(12)->setTime(15, 30), $this->usuariosSecretaria->first());
        CestaBasicaEntregue::create(['beneficiario_id' => $familias->first()->id, 'data_entrega' => $this->hoje->subDays(12)->toDateString(), 'quantidade' => 3, 'observacoes' => 'Entrega emergencial: família desalojada pela chuva.']);
    }

    // ------------------------------------------------------------------ salas

    private function salas(Collection $beneficiarios, Collection $profissionais): void
    {
        $prof = fn (string $nome) => $profissionais->firstWhere('nome_completo', $nome)->id;
        $criancas = $beneficiarios->filter(fn ($b) => $b->status === 'ativo' && $b->data_nascimento->age < 18)->values();
        $adultos = $beneficiarios->filter(fn ($b) => $b->status === 'ativo' && $b->data_nascimento->age >= 18)->values();

        $salas = [
            ['Reforço Escolar Infantil', 'Apoio em português e matemática para crianças do ensino fundamental. Terças e quintas, 14h.', 'Luciana Barbosa Martins', $criancas, 10],
            ['Alfabetização de Adultos (EJA)', 'Turma de alfabetização e letramento para adultos. Segundas e quartas, 19h.', 'Luciana Barbosa Martins', $adultos, 9],
            ['Informática Básica', 'Uso do celular, e-mail, internet e serviços públicos digitais (gov.br).', 'Patrícia Gomes Rocha', $adultos, 7],
            ['Grupo de Apoio Emocional', 'Encontros quinzenais com mediação psicológica.', 'Juliana Ferraz Alves', $adultos, 8],
            ['Corte e Costura', 'Oficina de geração de renda. Turma nova, inscrições abertas.', 'Patrícia Gomes Rocha', collect(), 0],
        ];

        foreach ($salas as $i => [$nome, $descricao, $professor, $publico, $vagas]) {
            $this->em($this->hoje->subMonthsNoOverflow(10 - $i * 2), $this->usuariosSecretaria->first());
            $sala = Sala::create(['nome' => $nome, 'descricao' => $descricao, 'profissional_id' => $prof($professor)]);

            if ($vagas && $publico->isNotEmpty()) {
                $ids = $publico->random(min($vagas, $publico->count()))->pluck('id')->all();
                $sala->alunos()->attach($ids);
                Auditoria::registrar('alunos_adicionados', $sala, [], ['beneficiario_ids' => $ids]);
            }
        }

        $this->em($this->hoje->subMonthsNoOverflow(2), $this->usuariosSecretaria->first());
        $sala = Sala::first();
        $aluno = $sala->alunos()->first();
        $sala->alunos()->detach($aluno->id);
        Auditoria::registrar('aluno_removido', $sala, ['beneficiario_id' => $aluno->id, 'nome' => $aluno->nome]);
    }

    // ------------------------------------------------------------------ financeiro

    private function financeiro(): void
    {
        $cat = CategoriaFinanceira::pluck('id', 'nome');
        $formas = ['PIX', 'PIX', 'PIX', 'Transferência', 'Dinheiro', 'Boleto'];
        $doadores = ['Igreja Presbiteriana de Alegre', 'Supermercado Bom Preço', 'Família Moulin', 'Anônimo', 'Loja Maçônica Fraternidade', 'Rotary Club Alegre', 'Padaria Pão Nosso', 'Farmácia Popular do Centro', 'Membros da IPB (oferta especial)'];

        $lanca = function (array $dados, ?CarbonImmutable $pagoEm = null, ?string $forma = null) {
            // Lançamentos de competência futura são cadastrados hoje (nada na auditoria fica "no futuro").
            $competencia = CarbonImmutable::parse($dados['data_lancamento'])->min($this->hoje);
            $this->em($competencia->setTime(mt_rand(9, 17), mt_rand(0, 59)), $this->tesoureiro);
            $l = LancamentoFinanceiro::create([...$dados, 'status' => 'pendente', 'user_id' => $this->tesoureiro->id]);

            if ($pagoEm && $pagoEm->lte($this->hoje)) {
                $this->em($pagoEm->setTime(mt_rand(9, 17), mt_rand(0, 59)), $this->tesoureiro);
                $l->update(['status' => 'pago', 'data_pagamento' => $pagoEm->toDateString(), 'forma_pagamento' => $forma]);
            }

            return $l;
        };

        for ($mes = 13; $mes >= 0; $mes--) {
            $inicio = $this->hoje->subMonthsNoOverflow($mes)->startOfMonth();
            $atual = $mes === 0;
            $dia = fn (int $d) => $inicio->addDays(min($d, $inicio->daysInMonth) - 1);
            $pagoSePassou = fn (CarbonImmutable $data) => $data->lte($this->hoje) ? $data : null;

            // ---- Receitas
            $lanca(['tipo' => 'receita', 'descricao' => 'Repasse mensal — oferta missionária', 'valor' => 2500, 'categoria_financeira_id' => $cat['Dízimos e ofertas'], 'data_lancamento' => $dia(5)->toDateString(), 'data_vencimento' => $dia(10)->toDateString(), 'favorecido' => 'Igreja Presbiteriana de Alegre'], $pagoSePassou($dia(mt_rand(5, 10))), 'Transferência');

            for ($d = 0, $n = mt_rand(4, 8); $d < $n; $d++) {
                $data = $dia(mt_rand(1, 28));
                if ($data->gt($this->hoje)) {
                    continue;
                }
                $lanca(['tipo' => 'receita', 'descricao' => 'Doação', 'valor' => [50, 80, 100, 100, 150, 200, 250, 300, 500][array_rand([1, 2, 3, 4, 5, 6, 7, 8, 9])], 'categoria_financeira_id' => $cat['Doações'], 'data_lancamento' => $data->toDateString(), 'favorecido' => $doadores[array_rand($doadores)]], $data, $formas[array_rand($formas)]);
            }

            if ($inicio->month % 3 === 0) {
                $lanca(['tipo' => 'receita', 'descricao' => 'Subvenção municipal — trimestre', 'valor' => 6000, 'categoria_financeira_id' => $cat['Convênios e subvenções'], 'data_lancamento' => $dia(15)->toDateString(), 'data_vencimento' => $dia(25)->toDateString(), 'favorecido' => 'Prefeitura Municipal de Alegre', 'documento' => 'Termo de Fomento 012/'.$inicio->year], $atual ? null : $dia(mt_rand(20, 28)), 'Transferência');
            }

            if (in_array($inicio->month, [6, 12], true)) {
                $lanca(['tipo' => 'receita', 'descricao' => $inicio->month === 6 ? 'Festa junina beneficente' : 'Bazar de Natal', 'valor' => mt_rand(2800, 5200), 'categoria_financeira_id' => $cat['Eventos e bazares'], 'data_lancamento' => $dia(20)->toDateString(), 'observacoes' => 'Valor líquido após despesas do evento.'], $pagoSePassou($dia(22)), 'Dinheiro');
            }

            // ---- Despesas fixas
            $lanca(['tipo' => 'despesa', 'descricao' => 'Aluguel da sede', 'valor' => 1200, 'categoria_financeira_id' => $cat['Aluguel'], 'data_lancamento' => $dia(1)->toDateString(), 'data_vencimento' => $dia(10)->toDateString(), 'favorecido' => 'Imobiliária Caparaó', 'documento' => 'Recibo '.$inicio->format('m/Y')], $pagoSePassou($dia(mt_rand(6, 10))), 'Boleto');

            $luz = $lanca(['tipo' => 'despesa', 'descricao' => 'Energia elétrica', 'valor' => mt_rand(18000, 32000) / 100, 'categoria_financeira_id' => $cat['Água, luz e internet'], 'data_lancamento' => $dia(3)->toDateString(), 'data_vencimento' => $dia(18)->toDateString(), 'favorecido' => 'EDP Espírito Santo'], $atual ? null : $dia(mt_rand(12, 18)), 'Boleto');
            $lanca(['tipo' => 'despesa', 'descricao' => 'Água e esgoto', 'valor' => mt_rand(9000, 15000) / 100, 'categoria_financeira_id' => $cat['Água, luz e internet'], 'data_lancamento' => $dia(3)->toDateString(), 'data_vencimento' => $dia(20)->toDateString(), 'favorecido' => 'SAAE Alegre'], $atual ? null : $dia(mt_rand(15, 20)), 'Boleto');
            $lanca(['tipo' => 'despesa', 'descricao' => 'Internet fibra', 'valor' => 119.90, 'categoria_financeira_id' => $cat['Água, luz e internet'], 'data_lancamento' => $dia(5)->toDateString(), 'data_vencimento' => $dia(15)->toDateString(), 'favorecido' => 'NetCaparaó Telecom'], $pagoSePassou($dia(15)), 'PIX');

            // ---- Variáveis
            $lanca(['tipo' => 'despesa', 'descricao' => 'Compra de alimentos para as cestas', 'valor' => mt_rand(180000, 320000) / 100, 'categoria_financeira_id' => $cat['Alimentação e cestas básicas'], 'data_lancamento' => $dia(8)->toDateString(), 'data_vencimento' => $dia(12)->toDateString(), 'favorecido' => 'Atacadão Sul Capixaba', 'documento' => 'NF '.mt_rand(10000, 99999)], $pagoSePassou($dia(12)), 'PIX');

            if (mt_rand(1, 100) <= 60) {
                $data = $dia(mt_rand(1, 25));
                $lanca(['tipo' => 'despesa', 'descricao' => ['Material escolar para o reforço', 'Material de limpeza', 'Papel e cartuchos de impressora', 'Copos, guardanapos e descartáveis'][mt_rand(0, 3)], 'valor' => mt_rand(8000, 45000) / 100, 'categoria_financeira_id' => $cat['Material de consumo'], 'data_lancamento' => $data->toDateString(), 'favorecido' => 'Papelaria Central'], $pagoSePassou($data), 'PIX');
            }
            if (mt_rand(1, 100) <= 40) {
                $data = $dia(mt_rand(1, 25));
                $lanca(['tipo' => 'despesa', 'descricao' => 'Combustível — visitas domiciliares', 'valor' => mt_rand(15000, 30000) / 100, 'categoria_financeira_id' => $cat['Transporte'], 'data_lancamento' => $data->toDateString(), 'favorecido' => 'Posto Caparaó'], $pagoSePassou($data), 'Dinheiro');
            }
            if ($inicio->month % 4 === 1) {
                $data = $dia(mt_rand(5, 20));
                $lanca(['tipo' => 'despesa', 'descricao' => 'Manutenção do ar-condicionado / pequenos reparos', 'valor' => mt_rand(25000, 90000) / 100, 'categoria_financeira_id' => $cat['Manutenção'], 'data_lancamento' => $data->toDateString(), 'favorecido' => 'Refrigeração Alegre'], $pagoSePassou($data->addDays(5)), 'PIX');
            }
            $lanca(['tipo' => 'despesa', 'descricao' => 'Contabilidade (honorários)', 'valor' => 350, 'categoria_financeira_id' => $cat['Honorários e serviços'], 'data_lancamento' => $dia(1)->toDateString(), 'data_vencimento' => $dia(10)->toDateString(), 'favorecido' => 'Escritório Contábil Fidelis'], $pagoSePassou($dia(10)), 'Boleto');
        }

        // Situações especiais para testar filtros e indicadores:
        // receita a receber (doação prometida)
        $lanca(['tipo' => 'receita', 'descricao' => 'Doação prometida — campanha de Natal', 'valor' => 2000, 'categoria_financeira_id' => $cat['Doações'], 'data_lancamento' => $this->hoje->subDays(5)->toDateString(), 'data_vencimento' => $this->hoje->addDays(15)->toDateString(), 'favorecido' => 'Supermercado Bom Preço']);
        // conta vencida (esquecida)
        $lanca(['tipo' => 'despesa', 'descricao' => 'Conserto da geladeira da cozinha', 'valor' => 480, 'categoria_financeira_id' => $cat['Manutenção'], 'data_lancamento' => $this->hoje->subDays(25)->toDateString(), 'data_vencimento' => $this->hoje->subDays(8)->toDateString(), 'favorecido' => 'Eletro Técnica Silva', 'documento' => 'OS 3321']);
        // próxima competência (futuro)
        $proximo = $this->hoje->addMonthNoOverflow()->startOfMonth();
        $lanca(['tipo' => 'despesa', 'descricao' => 'Aluguel da sede', 'valor' => 1200, 'categoria_financeira_id' => $cat['Aluguel'], 'data_lancamento' => $proximo->toDateString(), 'data_vencimento' => $proximo->addDays(9)->toDateString(), 'favorecido' => 'Imobiliária Caparaó', 'documento' => 'Recibo '.$proximo->format('m/Y')]);
        // lançamento cancelado
        $cancelado = $lanca(['tipo' => 'despesa', 'descricao' => 'Compra de cadeiras (desistência)', 'valor' => 1890, 'categoria_financeira_id' => $cat['Material de consumo'], 'data_lancamento' => $this->hoje->subMonthsNoOverflow(2)->toDateString(), 'favorecido' => 'Móveis Caparaó']);
        $this->em($this->hoje->subMonthsNoOverflow(2)->addDays(3), $this->tesoureiro);
        $cancelado->update(['status' => 'cancelado', 'observacoes' => 'Cadeiras recebidas por doação; compra cancelada.']);

        // Categoria desativada (sem uso)
        $this->em($this->hoje->subMonthsNoOverflow(6), $this->tesoureiro);
        CategoriaFinanceira::firstOrCreate(['nome' => 'Bingo beneficente', 'tipo' => 'receita'])->update(['ativo' => false]);
    }

    // ------------------------------------------------------------------ notificações

    private function notificacoes(Collection $profissionais): void
    {
        // Aniversariante de hoje -> notificação não lida para todos os usuários.
        $this->em($this->hoje->setTime(7, 0));
        Auth::forgetUser();
        NotificacaoAniversario::dispatch($profissionais->first());

        // Aniversários anteriores (já lidos ou não).
        foreach ($profissionais->slice(1, 5)->values() as $i => $p) {
            $quando = $this->hoje->subDays(($i + 1) * 9)->setTime(7, 0);
            $this->em($quando);
            NotificacaoAniversario::dispatch($p);
            if ($i >= 2) {
                Notificacao::where('dados->profissional_id', $p->id)->update(['data_leitura' => $quando->addHours(3)]);
            }
        }
    }

    // ------------------------------------------------------------------ acessos (auditoria)

    private function acessos(): void
    {
        $todos = User::where('ativo', true)->get();
        for ($d = 30; $d >= 0; $d--) {
            $dia = $this->hoje->subDays($d);
            if ($dia->isWeekend()) {
                continue;
            }
            foreach ($todos->random(mt_rand(1, min(3, $todos->count()))) as $u) {
                $this->em($dia->setTime(mt_rand(7, 9), mt_rand(0, 59)), $u);
                Auditoria::registrar('login', $u, descricao: "Login de {$u->name}", userId: $u->id);
            }
        }

        $this->em($this->hoje->subDays(4)->setTime(22, 41));
        Auth::forgetUser();
        Auditoria::registrar('login_falhou', null, [], ['email' => 'admin@charis.org'], 'Tentativa de login recusada (admin@charis.org)');
        $this->em($this->hoje->subDays(4)->setTime(22, 42));
        Auditoria::registrar('login_falhou', null, [], ['email' => 'admin@charis.org'], 'Tentativa de login recusada (admin@charis.org)');
        $inativo = User::where('ativo', false)->first();
        $this->em($this->hoje->subDays(2)->setTime(8, 5));
        Auditoria::registrar('login_falhou', $inativo, [], ['email' => $inativo->email], "Login de usuário desativado ({$inativo->email})");
    }

    // ------------------------------------------------------------------ helpers

    /** Simula "agora" (datas de criação e auditoria) e o usuário que está fazendo a ação. */
    private function em(CarbonImmutable $quando, ?User $usuario = null): void
    {
        Carbon::setTestNow($quando);
        CarbonImmutable::setTestNow($quando);
        $usuario ? Auth::setUser($usuario) : null;
    }
}
