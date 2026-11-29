import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToolbarModule } from 'primeng/toolbar';
import { TooltipModule } from 'primeng/tooltip';
import { Profissional } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { ProfissionalService } from '@/app/core/services/recursos.service';
import { AgendamentoForm } from '../atendimentos/agendamento-form';
import { ProfissionalForm } from './profissional-form';

@Component({
    selector: 'app-profissionais',
    standalone: true,
    imports: [TableModule, ButtonModule, ToolbarModule, InputTextModule, IconFieldModule, InputIconModule, TagModule, TooltipModule, RouterModule, ProfissionalForm, AgendamentoForm],
    template: `
        <div class="card">
            <p-toolbar styleClass="mb-6">
                <ng-template #start>
                    <h1 class="page-title">Profissionais</h1>
                </ng-template>
                <ng-template #end>
                    <p-button label="Novo profissional" icon="pi pi-plus" (onClick)="novo()" />
                </ng-template>
            </p-toolbar>

            <div class="flex flex-wrap gap-4 mb-4 text-sm">
                <span><b>{{ profissionais().length }}</b> cadastrados</span>
                <span class="text-green-600"><b>{{ totalAtivos() }}</b> ativos</span>
            </div>

            <p-table
                #dt
                [value]="profissionais()"
                [rows]="10"
                [paginator]="true"
                [globalFilterFields]="['nome_completo', 'numero_registro', 'perfil', 'area_atuacao.nome_area']"
                [loading]="carregando()"
                [rowHover]="true"
                dataKey="id"
                [tableStyle]="{ 'min-width': '60rem' }"
            >
                <ng-template #caption>
                    <div class="flex justify-end">
                        <p-iconfield>
                            <p-inputicon styleClass="pi pi-search" />
                            <input pInputText type="text" (input)="dt.filterGlobal($any($event.target).value, 'contains')" placeholder="Buscar nome, registro, perfil..." />
                        </p-iconfield>
                    </div>
                </ng-template>
                <ng-template #header>
                    <tr>
                        <th pSortableColumn="nome_completo">Nome <p-sortIcon field="nome_completo" /></th>
                        <th pSortableColumn="perfil">Perfil <p-sortIcon field="perfil" /></th>
                        <th pSortableColumn="area_atuacao.nome_area">Área <p-sortIcon field="area_atuacao.nome_area" /></th>
                        <th>Registro</th>
                        <th>Telefone</th>
                        <th>Status</th>
                        <th style="width: 14rem"></th>
                    </tr>
                </ng-template>
                <ng-template #body let-p>
                    <tr>
                        <td><a [routerLink]="['/profissionais', p.id]" class="font-medium text-primary hover:underline">{{ p.nome_completo }}</a></td>
                        <td>{{ p.perfil }}</td>
                        <td>{{ p.area_atuacao?.nome_area }}</td>
                        <td>{{ p.numero_registro }}</td>
                        <td>{{ p.telefone }}</td>
                        <td><p-tag [value]="p.status" [severity]="p.status === 'ativo' ? 'success' : 'secondary'" /></td>
                        <td class="text-right whitespace-nowrap">
                            <p-button icon="pi pi-calendar-plus" [rounded]="true" [text]="true" pTooltip="Agendar atendimento" [disabled]="p.status !== 'ativo'" (onClick)="agendar(p)" />
                            <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" pTooltip="Editar" (onClick)="editar(p)" />
                            <p-button [icon]="p.status === 'ativo' ? 'pi pi-ban' : 'pi pi-check-circle'" [rounded]="true" [text]="true" [severity]="p.status === 'ativo' ? 'warn' : 'success'" [pTooltip]="p.status === 'ativo' ? 'Inativar' : 'Ativar'" (onClick)="alternarStatus(p)" />
                            <p-button icon="pi pi-trash" [rounded]="true" [text]="true" severity="danger" pTooltip="Excluir" (onClick)="excluir(p)" />
                        </td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr><td colspan="7" class="text-center text-muted-color py-6">Nenhum profissional encontrado.</td></tr>
                </ng-template>
            </p-table>
        </div>

        <app-profissional-form [(visible)]="dialogo" [profissional]="selecionado()" (salvo)="carregar()" />
        <app-agendamento-form [(visible)]="dialogoAgendamento" [profissionalId]="selecionado()?.id ?? null" />
    `
})
export class Profissionais implements OnInit {
    private service = inject(ProfissionalService);
    private notify = inject(NotifyService);

    profissionais = signal<Profissional[]>([]);
    carregando = signal(true);
    dialogo = signal(false);
    dialogoAgendamento = signal(false);
    selecionado = signal<Profissional | null>(null);

    totalAtivos = computed(() => this.profissionais().filter((p) => p.status === 'ativo').length);

    ngOnInit(): void {
        this.carregar();
    }

    carregar(): void {
        this.carregando.set(true);
        this.service.listar().subscribe({
            next: (lista) => {
                this.profissionais.set(lista);
                this.carregando.set(false);
            },
            error: (e) => {
                this.notify.erro(e);
                this.carregando.set(false);
            }
        });
    }

    novo(): void {
        this.selecionado.set(null);
        this.dialogo.set(true);
    }

    editar(p: Profissional): void {
        this.selecionado.set(p);
        this.dialogo.set(true);
    }

    agendar(p: Profissional): void {
        this.selecionado.set(p);
        this.dialogoAgendamento.set(true);
    }

    alternarStatus(p: Profissional): void {
        this.service.alternarStatus(p.id).subscribe({
            next: (r) => {
                this.notify.sucesso(r.message);
                this.profissionais.update((lista) => lista.map((x) => (x.id === p.id ? { ...x, status: r.status } : x)));
            },
            error: (e) => this.notify.erro(e)
        });
    }

    excluir(p: Profissional): void {
        this.notify.confirmar(
            `Excluir o profissional <b>${p.nome_completo}</b>?`,
            () =>
                this.service.excluir(p.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.profissionais.update((lista) => lista.filter((x) => x.id !== p.id));
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Excluir' }
        );
    }
}
