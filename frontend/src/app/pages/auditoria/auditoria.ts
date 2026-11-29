import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableLazyLoadEvent, TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { FiltrosAuditoria, RegistroAuditoria } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { AuditoriaService } from '@/app/core/services/recursos.service';
import { toApiDate } from '@/app/core/utils';

interface Diferenca {
    campo: string;
    antes: unknown;
    depois: unknown;
}

@Component({
    selector: 'app-auditoria',
    standalone: true,
    imports: [TableModule, TagModule, ButtonModule, SelectModule, DatePickerModule, InputTextModule, IconFieldModule, InputIconModule, TooltipModule, FormsModule, DatePipe],
    template: `
        <div class="card">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-2">
                <h1 class="page-title">Auditoria</h1>
                <span class="text-muted-color">{{ total() }} registro(s)</span>
            </div>
            <p class="text-muted-color mt-0 mb-6">Histórico de quem criou, alterou ou excluiu informações no sistema, além de acessos (logins).</p>

            <div class="grid grid-cols-12 gap-3 mb-4">
                <p-datepicker class="col-span-12 md:col-span-6 xl:col-span-3" [ngModel]="periodo()" (ngModelChange)="periodo.set($event)" selectionMode="range" dateFormat="dd/mm/yy" placeholder="Período" [showIcon]="true" [showButtonBar]="true" [readonlyInput]="true" styleClass="w-full" />
                <p-select class="col-span-12 md:col-span-6 xl:col-span-2" [options]="filtros()?.usuarios ?? []" [ngModel]="usuario()" (ngModelChange)="usuario.set($event)" optionLabel="name" optionValue="id" [showClear]="true" placeholder="Usuário" styleClass="w-full" />
                <p-select class="col-span-12 md:col-span-6 xl:col-span-2" [options]="filtros()?.modelos ?? []" [ngModel]="modelo()" (ngModelChange)="modelo.set($event)" optionLabel="label" optionValue="value" [showClear]="true" placeholder="Módulo" styleClass="w-full" />
                <p-select class="col-span-12 md:col-span-6 xl:col-span-2" [options]="filtros()?.eventos ?? []" [ngModel]="evento()" (ngModelChange)="evento.set($event)" optionLabel="label" optionValue="value" [showClear]="true" placeholder="Ação" styleClass="w-full" />
                <p-iconfield class="col-span-12 xl:col-span-3">
                    <p-inputicon styleClass="pi pi-search" />
                    <input pInputText type="text" class="w-full" [ngModel]="busca()" (ngModelChange)="busca.set($event)" placeholder="Buscar na descrição..." />
                </p-iconfield>
            </div>

            <p-table
                [value]="registros()"
                [lazy]="true"
                (onLazyLoad)="paginar($event)"
                [paginator]="true"
                [rows]="porPagina"
                [first]="primeiro()"
                [totalRecords]="total()"
                [rowsPerPageOptions]="[20, 50, 100]"
                [loading]="carregando()"
                dataKey="id"
                [rowHover]="true"
                [tableStyle]="{ 'min-width': '60rem' }"
            >
                <ng-template #header>
                    <tr>
                        <th style="width: 3rem"></th>
                        <th>Data e hora</th>
                        <th>Usuário</th>
                        <th>Ação</th>
                        <th>Registro</th>
                        <th>IP</th>
                    </tr>
                </ng-template>
                <ng-template #body let-r let-expanded="expanded">
                    <tr>
                        <td>
                            @if (temDetalhes(r)) {
                                <p-button type="button" [pRowToggler]="r" [text]="true" [rounded]="true" severity="secondary" [icon]="expanded ? 'pi pi-chevron-down' : 'pi pi-chevron-right'" ariaLabel="Detalhes" />
                            }
                        </td>
                        <td class="whitespace-nowrap">{{ r.created_at | date: 'dd/MM/yyyy HH:mm:ss' }}</td>
                        <td>{{ r.usuario?.name ?? 'Sistema' }}</td>
                        <td><p-tag [value]="rotuloEvento(r.evento)" [severity]="severidade(r.evento)" /></td>
                        <td>{{ r.descricao }}</td>
                        <td class="text-muted-color text-sm" [pTooltip]="r.user_agent">{{ r.ip ?? '—' }}</td>
                    </tr>
                </ng-template>
                <ng-template #expandedrow let-r>
                    <tr>
                        <td colspan="6" class="bg-surface-50 dark:bg-surface-950">
                            <table class="w-full text-sm">
                                <thead>
                                    <tr class="text-left text-muted-color">
                                        <th class="py-1 pr-4 w-1/4">Campo</th>
                                        @if (r.valores_antigos) { <th class="py-1 pr-4">Antes</th> }
                                        @if (r.valores_novos) { <th class="py-1">Depois</th> }
                                    </tr>
                                </thead>
                                <tbody>
                                    @for (d of diferencas(r); track d.campo) {
                                        <tr class="border-t border-surface">
                                            <td class="py-1 pr-4 font-medium">{{ d.campo }}</td>
                                            @if (r.valores_antigos) { <td class="py-1 pr-4 text-red-500 break-all">{{ formatar(d.antes) }}</td> }
                                            @if (r.valores_novos) { <td class="py-1 text-green-600 break-all">{{ formatar(d.depois) }}</td> }
                                        </tr>
                                    }
                                </tbody>
                            </table>
                        </td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr><td colspan="6" class="text-center text-muted-color py-6">Nenhum registro encontrado.</td></tr>
                </ng-template>
            </p-table>
        </div>
    `
})
export class Auditoria {
    private service = inject(AuditoriaService);
    private notify = inject(NotifyService);

    filtros = signal<FiltrosAuditoria | null>(null);
    registros = signal<RegistroAuditoria[]>([]);
    total = signal(0);
    carregando = signal(false);
    primeiro = signal(0);
    porPagina = 20;

    periodo = signal<Date[] | null>(null);
    usuario = signal<number | null>(null);
    modelo = signal<string | null>(null);
    evento = signal<string | null>(null);
    busca = signal('');

    private rotulos: Record<string, string> = {};

    constructor() {
        this.service.filtros().subscribe({
            next: (f) => {
                this.filtros.set(f);
                this.rotulos = Object.fromEntries(f.eventos.map((e) => [e.value, e.label]));
            },
            error: (e) => this.notify.erro(e)
        });

        // Qualquer filtro alterado volta para a página 1.
        let timer: ReturnType<typeof setTimeout> | undefined;
        effect(() => {
            this.periodo();
            this.usuario();
            this.modelo();
            this.evento();
            this.busca();
            clearTimeout(timer);
            timer = setTimeout(() => this.carregar(1), 300);
        });
    }

    paginar(e: TableLazyLoadEvent): void {
        const rows = e.rows ?? this.porPagina;
        const first = e.first ?? 0;
        if (rows === this.porPagina && first === this.primeiro()) return; // carga inicial já feita pelo effect
        this.porPagina = rows;
        this.carregar(Math.floor(first / rows) + 1);
    }

    private carregar(page: number): void {
        const [inicio, fim] = this.periodo() ?? [];
        this.carregando.set(true);
        this.service
            .listar({
                page,
                per_page: this.porPagina,
                data_inicio: toApiDate(inicio),
                data_fim: toApiDate(fim ?? inicio),
                user_id: this.usuario(),
                modelo: this.modelo(),
                evento: this.evento(),
                search: this.busca()
            })
            .subscribe({
                next: (p) => {
                    this.registros.set(p.data);
                    this.total.set(p.total);
                    this.primeiro.set((p.current_page - 1) * p.per_page);
                    this.carregando.set(false);
                },
                error: (e) => {
                    this.notify.erro(e);
                    this.carregando.set(false);
                }
            });
    }

    temDetalhes(r: RegistroAuditoria): boolean {
        return !!(r.valores_antigos || r.valores_novos);
    }

    diferencas(r: RegistroAuditoria): Diferenca[] {
        const campos = new Set([...Object.keys(r.valores_antigos ?? {}), ...Object.keys(r.valores_novos ?? {})]);
        return [...campos].map((campo) => ({ campo, antes: r.valores_antigos?.[campo], depois: r.valores_novos?.[campo] }));
    }

    formatar(v: unknown): string {
        if (v === null || v === undefined || v === '') return '—';
        return typeof v === 'object' ? JSON.stringify(v) : String(v);
    }

    rotuloEvento(evento: string): string {
        return this.rotulos[evento] ?? evento;
    }

    severidade(evento: string): 'success' | 'info' | 'danger' | 'warn' | 'secondary' {
        switch (evento) {
            case 'criado':
            case 'alunos_adicionados':
                return 'success';
            case 'atualizado':
                return 'info';
            case 'excluido':
            case 'aluno_removido':
                return 'danger';
            case 'login_falhou':
                return 'warn';
            default:
                return 'secondary';
        }
    }
}
