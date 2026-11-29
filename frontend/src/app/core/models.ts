// Tipos que espelham as respostas da API Laravel.

export type Status = 'ativo' | 'inativo' | 'pendente';
export type StatusAgendamento = 'pendente' | 'cancelado' | 'realizado';

export type Perfil = 'admin' | 'secretario' | 'tesoureiro';

export const PERFIS: { value: Perfil; label: string; descricao: string }[] = [
    { value: 'admin', label: 'Administrador', descricao: 'Acesso total, inclusive auditoria e usuários' },
    { value: 'secretario', label: 'Secretário(a)', descricao: 'Cadastros, atendimentos, cestas, salas e relatórios' },
    { value: 'tesoureiro', label: 'Tesoureiro(a)', descricao: 'Financeiro' }
];

export interface User {
    id: number;
    name: string;
    email: string;
    perfil: Perfil;
    ativo: boolean;
    created_at?: string;
}

export interface Estado {
    id: number;
    sigla: string;
    nome?: string;
}

export interface Cidade {
    id: number;
    nome: string;
    estado_id: number;
    estado?: Estado;
}

export interface AreaAtuacao {
    id: number;
    nome_area: string;
}

export interface TipoAtendimento {
    id: number;
    nome: string;
}

export interface Opcoes {
    perfis: string[];
    limitacoes: string[];
    sexos: string[];
    escolaridades: string[];
}

export interface Beneficiario {
    id: number;
    nome: string;
    data_nascimento: string;
    sexo: string;
    cpf: string;
    email?: string | null;
    telefone?: string | null;
    endereco_logradouro: string;
    endereco_numero: string;
    endereco_complemento?: string | null;
    endereco_bairro: string;
    cidade_id: number;
    cidade?: Cidade;
    cep: string;
    escolaridade?: string | null;
    ocupacao?: string | null;
    cadunico?: string | null;
    limitacoes?: string[] | null;
    outras_limitacoes?: string | null;
    status: Status;
    observacoes?: string | null;
    updated_at?: string;
    // carregados no perfil
    agendamentos?: Agendamento[];
    atendimentos_realizados?: Atendimento[];
    cestas_basicas_entregues?: Cesta[];
    salas?: Pick<Sala, 'id' | 'nome'>[];
}

export interface Profissional {
    id: number;
    nome_completo: string;
    data_nascimento: string;
    sexo: string;
    cpf: string;
    telefone: string;
    email?: string | null;
    numero_registro: string;
    area_atuacao_id: number;
    area_atuacao?: AreaAtuacao;
    perfil: string;
    status: Exclude<Status, 'pendente'>;
    observacoes?: string | null;
    // carregados no perfil
    salas?: Sala[];
    atendimentos_realizados?: Atendimento[];
    atendimentos_realizados_count?: number;
    agendamentos?: Agendamento[];
}

interface ResumoPessoa {
    id: number;
    nome: string;
    cpf?: string;
}

export interface Atendimento {
    id: number;
    beneficiario_id: number;
    profissional_id: number;
    tipo_de_atendimento_id: number;
    area_atendimento_id: number;
    data_hora_atendimento: string;
    hora_registro: string;
    descricao_atendimento: string;
    agendamento_origem_id?: number | null;
    beneficiario?: ResumoPessoa;
    profissional?: { id: number; nome_completo: string };
    area_atendimento?: AreaAtuacao;
    tipo_de_atendimento?: TipoAtendimento;
}

export interface Agendamento {
    id: number;
    beneficiario_id: number;
    profissional_id: number;
    tipo_de_atendimento_id: number;
    area_atendimento_id: number;
    data_hora_agendamento: string;
    hora_registro: string;
    observacoes_agendamento?: string | null;
    status_agendamento: StatusAgendamento;
    beneficiario?: ResumoPessoa;
    profissional?: { id: number; nome_completo: string };
    area_atendimento?: AreaAtuacao;
    tipo_de_atendimento?: TipoAtendimento;
}

export interface Cesta {
    id: number;
    beneficiario_id: number;
    data_entrega: string;
    quantidade: number;
    observacoes?: string | null;
    beneficiario?: ResumoPessoa;
}

export interface Sala {
    id: number;
    nome: string;
    descricao?: string | null;
    profissional_id: number;
    profissional?: { id: number; nome_completo: string };
    alunos_count?: number;
    alunos?: Beneficiario[];
}

export interface Notificacao {
    id: number;
    tipo: string;
    titulo: string;
    dados?: Record<string, unknown> | null;
    data_leitura: string | null;
    created_at: string;
}

export interface Paginado<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface Dashboard {
    ano: number;
    totais: {
        beneficiarios: number;
        beneficiarios_ativos: number;
        profissionais: number;
        cestas: number;
        atendimentos: number;
        agendamentos_pendentes: number;
    };
    beneficiarios_por_sexo: Record<string, number>;
    profissionais_por_area: Record<string, number>;
    atendimentos_por_mes: number[];
    cestas_por_mes: number[];
    proximos_agendamentos: Agendamento[];
}

export interface ResumoAtendimentos {
    hoje: number;
    semana: number;
    agendamentos_pendentes: number;
    agendamentos_cancelados: number;
}

/** Resposta simples de ações (toggle, excluir...). */
export interface Mensagem {
    message: string;
}

// ---------------------------------------------------------------- Financeiro

export type TipoLancamento = 'receita' | 'despesa';
export type StatusLancamento = 'pendente' | 'pago' | 'cancelado';

export interface CategoriaFinanceira {
    id: number;
    nome: string;
    tipo: TipoLancamento;
    ativo: boolean;
    lancamentos_count?: number;
}

export interface Lancamento {
    id: number;
    tipo: TipoLancamento;
    descricao: string;
    /** Decimal serializado como string pela API (ex.: "350.75"). */
    valor: string;
    categoria_financeira_id: number;
    categoria?: Pick<CategoriaFinanceira, 'id' | 'nome' | 'tipo'>;
    data_lancamento: string;
    data_vencimento: string | null;
    data_pagamento: string | null;
    status: StatusLancamento;
    vencido: boolean;
    forma_pagamento: string | null;
    favorecido: string | null;
    documento: string | null;
    observacoes: string | null;
    usuario?: { id: number; name: string } | null;
    created_at?: string;
}

export interface ResumoFinanceiro {
    ano: number;
    saldo_atual: number;
    receitas_ano: number;
    despesas_ano: number;
    resultado_ano: number;
    a_receber: number;
    a_pagar: number;
    vencidos: number;
    receitas_por_mes: number[];
    despesas_por_mes: number[];
    receitas_por_categoria: Record<string, number>;
    despesas_por_categoria: Record<string, number>;
    proximos_vencimentos: Lancamento[];
    formas_pagamento: string[];
}

// ---------------------------------------------------------------- Auditoria

export interface RegistroAuditoria {
    id: number;
    user_id: number | null;
    usuario?: { id: number; name: string; email?: string } | null;
    evento: string;
    auditable_type: string | null;
    auditable_id: number | null;
    modelo: string | null;
    descricao: string;
    valores_antigos: Record<string, unknown> | null;
    valores_novos: Record<string, unknown> | null;
    ip: string | null;
    user_agent: string | null;
    created_at: string;
}

export interface Opcao<T = string> {
    label: string;
    value: T;
}

export interface FiltrosAuditoria {
    eventos: Opcao[];
    modelos: Opcao[];
    usuarios: { id: number; name: string }[];
}
