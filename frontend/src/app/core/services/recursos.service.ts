import { inject, Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import {
    Agendamento,
    AreaAtuacao,
    Atendimento,
    Beneficiario,
    Cesta,
    Cidade,
    Dashboard,
    FiltrosAuditoria,
    Lancamento,
    CategoriaFinanceira,
    RegistroAuditoria,
    ResumoFinanceiro,
    Mensagem,
    Notificacao,
    Opcoes,
    Paginado,
    Profissional,
    ResumoAtendimentos,
    Sala,
    StatusAgendamento,
    TipoAtendimento
} from '@/app/core/models';
import { ApiService, Params } from './api.service';
import { CrudService } from './crud.service';

@Injectable({ providedIn: 'root' })
export class BeneficiarioService extends CrudService<Beneficiario> {
    protected readonly recurso = 'beneficiarios';

    alternarStatus(id: number): Observable<Mensagem & { status: Beneficiario['status'] }> {
        return this.api.patch(`${this.recurso}/${id}/toggle-status`);
    }
}

@Injectable({ providedIn: 'root' })
export class ProfissionalService extends CrudService<Profissional> {
    protected readonly recurso = 'profissionais';

    alternarStatus(id: number): Observable<Mensagem & { status: Profissional['status'] }> {
        return this.api.patch(`${this.recurso}/${id}/toggle-status`);
    }
}

@Injectable({ providedIn: 'root' })
export class AtendimentoService extends CrudService<Atendimento> {
    protected readonly recurso = 'atendimentos';

    resumo(): Observable<ResumoAtendimentos> {
        return this.api.get('atendimentos/resumo');
    }
}

@Injectable({ providedIn: 'root' })
export class AgendamentoService extends CrudService<Agendamento> {
    protected readonly recurso = 'agendamentos';

    listarPorStatus(status: StatusAgendamento | 'todos', params?: Params): Observable<Agendamento[]> {
        return this.listar({ ...params, status });
    }

    confirmar(id: number, descricao_atendimento?: string): Observable<Mensagem> {
        return this.api.post(`${this.recurso}/${id}/confirmar`, { descricao_atendimento });
    }

    cancelar(id: number): Observable<Mensagem> {
        return this.api.patch(`${this.recurso}/${id}/cancelar`);
    }

    prontuario(id: number): Observable<void> {
        return this.api.download(`${this.recurso}/${id}/prontuario`, undefined, 'prontuario.pdf');
    }
}

@Injectable({ providedIn: 'root' })
export class CestaService extends CrudService<Cesta> {
    protected readonly recurso = 'cestas';
}

@Injectable({ providedIn: 'root' })
export class SalaService extends CrudService<Sala> {
    protected readonly recurso = 'salas';

    adicionarAlunos(salaId: number, beneficiario_ids: number[]): Observable<Mensagem> {
        return this.api.post(`${this.recurso}/${salaId}/alunos`, { beneficiario_ids });
    }

    removerAluno(salaId: number, beneficiarioId: number): Observable<Mensagem> {
        return this.api.delete(`${this.recurso}/${salaId}/alunos/${beneficiarioId}`);
    }
}

@Injectable({ providedIn: 'root' })
export class NotificacaoService {
    private api = inject(ApiService);

    listar(page = 1, naoLidas = false): Observable<Paginado<Notificacao>> {
        return this.api.get('notificacoes', { page, nao_lidas: naoLidas || null });
    }

    contagem(): Observable<{ nao_lidas: number }> {
        return this.api.get('notificacoes/contagem');
    }

    marcarComoLida(id: number): Observable<Mensagem> {
        return this.api.patch(`notificacoes/${id}/lida`);
    }

    marcarTodasComoLidas(): Observable<Mensagem> {
        return this.api.post('notificacoes/marcar-todas-como-lidas');
    }
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
    private api = inject(ApiService);

    carregar(ano?: number): Observable<Dashboard> {
        return this.api.get('dashboard', { ano });
    }
}

@Injectable({ providedIn: 'root' })
export class RelatorioService {
    private api = inject(ApiService);

    atendimentosPorPeriodo(data_inicio: string, data_fim: string): Observable<void> {
        return this.api.download('relatorios/atendimentos/periodo', { data_inicio, data_fim });
    }

    atendimentosPorBeneficiario(beneficiario_id: number): Observable<void> {
        return this.api.download('relatorios/atendimentos/beneficiario', { beneficiario_id });
    }

    cestas(params: { beneficiario_id?: number | null; data_inicio?: string | null; data_fim?: string | null }): Observable<void> {
        return this.api.download('relatorios/cestas', params);
    }

    anual(ano: number): Observable<void> {
        return this.api.download('relatorios/anual', { ano });
    }
}

/** Listas de apoio (selects). As que não mudam ficam em cache durante a sessão. */
@Injectable({ providedIn: 'root' })
export class LookupService {
    private api = inject(ApiService);

    readonly areas$ = this.api.get<AreaAtuacao[]>('lookups/areas').pipe(shareReplay(1));
    readonly tiposAtendimento$ = this.api.get<TipoAtendimento[]>('lookups/tipos-atendimento').pipe(shareReplay(1));
    readonly horarios$ = this.api.get<string[]>('lookups/horarios').pipe(shareReplay(1));
    readonly opcoes$ = this.api.get<Opcoes>('lookups/opcoes').pipe(shareReplay(1));

    cidades(search: string): Observable<Cidade[]> {
        return this.api.get('lookups/cidades', { search });
    }
}

@Injectable({ providedIn: 'root' })
export class FinanceiroService {
    private api = inject(ApiService);

    resumo(ano?: number): Observable<ResumoFinanceiro> {
        return this.api.get('financeiro/resumo', { ano });
    }

    lancamentos(params?: Params): Observable<Lancamento[]> {
        return this.api.get('financeiro/lancamentos', params);
    }

    salvarLancamento(dados: Partial<Lancamento>, id?: number | null): Observable<Lancamento> {
        return id ? this.api.put(`financeiro/lancamentos/${id}`, dados) : this.api.post('financeiro/lancamentos', dados);
    }

    excluirLancamento(id: number): Observable<Mensagem> {
        return this.api.delete(`financeiro/lancamentos/${id}`);
    }

    pagar(id: number, dados: { data_pagamento: string | null; forma_pagamento: string | null }): Observable<Mensagem> {
        return this.api.patch(`financeiro/lancamentos/${id}/pagar`, dados);
    }

    cancelar(id: number): Observable<Mensagem> {
        return this.api.patch(`financeiro/lancamentos/${id}/cancelar`);
    }

    categorias(params?: Params): Observable<CategoriaFinanceira[]> {
        return this.api.get('financeiro/categorias', params);
    }

    salvarCategoria(dados: Partial<CategoriaFinanceira>, id?: number | null): Observable<CategoriaFinanceira> {
        return id ? this.api.put(`financeiro/categorias/${id}`, dados) : this.api.post('financeiro/categorias', dados);
    }

    excluirCategoria(id: number): Observable<Mensagem> {
        return this.api.delete(`financeiro/categorias/${id}`);
    }

    relatorio(params: Params): Observable<void> {
        return this.api.download('financeiro/relatorio', params, 'financeiro.pdf');
    }
}

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
    private api = inject(ApiService);

    listar(params: Params): Observable<Paginado<RegistroAuditoria>> {
        return this.api.get('auditoria', params);
    }

    filtros(): Observable<FiltrosAuditoria> {
        return this.api.get('auditoria/filtros');
    }
}
