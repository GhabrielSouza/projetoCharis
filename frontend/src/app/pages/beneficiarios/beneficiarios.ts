import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToolbarModule } from 'primeng/toolbar';
import { TooltipModule } from 'primeng/tooltip';
import { Beneficiario } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { BeneficiarioService } from '@/app/core/services/recursos.service';
import { fromApiDate, idade } from '@/app/core/utils';
import { BeneficiarioForm } from './beneficiario-form';

@Component({
    selector: 'app-beneficiarios',
    standalone: true,
    imports: [TableModule, ButtonModule, ToolbarModule, InputTextModule, IconFieldModule, InputIconModule, TagModule, TooltipModule, SelectButtonModule, FormsModule, RouterModule, DatePipe, BeneficiarioForm],
    template: `
        <div class="card">
            <p-toolbar styleClass="mb-6">
                <ng-template #start>
                    <h1 class="page-title">Beneficiários</h1>
                </ng-template>
                <ng-template #end>
                    <p-button label="Novo beneficiário" icon="pi pi-plus" (onClick)="novo()" />
                </ng-template>
            </p-toolbar>

            <div class="flex flex-wrap gap-4 mb-4 text-sm">
                <span><b>{{ beneficiarios().length }}</b> cadastrados</span>
                <span class="text-green-600"><b>{{ totalAtivos() }}</b> ativos</span>
                <span class="text-muted-color"><b>{{ beneficiarios().length - totalAtivos() }}</b> inativos/pendentes</span>
            </div>

            <p-table
                #dt
                [value]="filtrados()"
                [rows]="10"
                [paginator]="true"
                [rowsPerPageOptions]="[10, 25, 50]"
                [globalFilterFields]="['nome', 'cpf', 'telefone', 'cidade.nome']"
                [loading]="carregando()"
                [rowHover]="true"
                dataKey="id"
                [showCurrentPageReport]="true"
                currentPageReportTemplate="{first} a {last} de {totalRecords}"
                [tableStyle]="{ 'min-width': '60rem' }"
            >
                <ng-template #caption>
                    <div class="flex flex-wrap items-center justify-between gap-4">
                        <p-selectbutton [options]="filtrosStatus" [ngModel]="status()" (ngModelChange)="status.set($event)" optionLabel="label" optionValue="value" [allowEmpty]="false" />
                        <p-iconfield>
                            <p-inputicon styleClass="pi pi-search" />
                            <input pInputText type="text" (input)="dt.filterGlobal($any($event.target).value, 'contains')" placeholder="Buscar por nome, CPF..." />
                        </p-iconfield>
                    </div>
                </ng-template>
                <ng-template #header>
                    <tr>
                        <th pSortableColumn="nome">Nome <p-sortIcon field="nome" /></th>
                        <th>CPF</th>
                        <th pSortableColumn="data_nascimento">Idade <p-sortIcon field="data_nascimento" /></th>
                        <th>Telefone</th>
                        <th pSortableColumn="cidade.nome">Cidade <p-sortIcon field="cidade.nome" /></th>
                        <th pSortableColumn="status">Status <p-sortIcon field="status" /></th>
                        <th style="width: 12rem"></th>
                    </tr>
                </ng-template>
                <ng-template #body let-b>
                    <tr>
                        <td>
                            <a [routerLink]="['/beneficiarios', b.id]" class="font-medium text-primary hover:underline">{{ b.nome }}</a>
                        </td>
                        <td>{{ b.cpf }}</td>
                        <td>{{ idade(b.data_nascimento) }} anos <span class="text-muted-color text-sm">({{ data(b.data_nascimento) | date: 'dd/MM/yyyy' }})</span></td>
                        <td>{{ b.telefone || '—' }}</td>
                        <td>{{ b.cidade?.nome }}{{ b.cidade?.estado ? ' / ' + b.cidade.estado.sigla : '' }}</td>
                        <td><p-tag [value]="b.status" [severity]="severidade(b.status)" /></td>
                        <td class="text-right whitespace-nowrap">
                            <p-button icon="pi pi-eye" [rounded]="true" [text]="true" pTooltip="Ver perfil" [routerLink]="['/beneficiarios', b.id]" />
                            <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" pTooltip="Editar" (onClick)="editar(b)" />
                            <p-button [icon]="b.status === 'ativo' ? 'pi pi-ban' : 'pi pi-check-circle'" [rounded]="true" [text]="true" [severity]="b.status === 'ativo' ? 'warn' : 'success'" [pTooltip]="b.status === 'ativo' ? 'Inativar' : 'Ativar'" (onClick)="alternarStatus(b)" />
                            <p-button icon="pi pi-trash" [rounded]="true" [text]="true" severity="danger" pTooltip="Excluir" (onClick)="excluir(b)" />
                        </td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage>
                    <tr><td colspan="7" class="text-center text-muted-color py-6">Nenhum beneficiário encontrado.</td></tr>
                </ng-template>
            </p-table>
        </div>

        <app-beneficiario-form [(visible)]="dialogo" [beneficiario]="selecionado()" (salvo)="carregar()" />
    `
})
export class Beneficiarios implements OnInit {
    private service = inject(BeneficiarioService);
    private notify = inject(NotifyService);

    beneficiarios = signal<Beneficiario[]>([]);
    carregando = signal(true);
    dialogo = signal(false);
    selecionado = signal<Beneficiario | null>(null);
    status = signal<string>('todos');

    filtrosStatus = [
        { label: 'Todos', value: 'todos' },
        { label: 'Ativos', value: 'ativo' },
        { label: 'Inativos', value: 'inativo' },
        { label: 'Pendentes', value: 'pendente' }
    ];

    totalAtivos = computed(() => this.beneficiarios().filter((b) => b.status === 'ativo').length);
    filtrados = computed(() => (this.status() === 'todos' ? this.beneficiarios() : this.beneficiarios().filter((b) => b.status === this.status())));

    idade = idade;
    data = fromApiDate;

    ngOnInit(): void {
        this.carregar();
    }

    carregar(): void {
        this.carregando.set(true);
        this.service.listar().subscribe({
            next: (lista) => {
                this.beneficiarios.set(lista);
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

    editar(b: Beneficiario): void {
        this.selecionado.set(b);
        this.dialogo.set(true);
    }

    alternarStatus(b: Beneficiario): void {
        this.service.alternarStatus(b.id).subscribe({
            next: (r) => {
                this.notify.sucesso(r.message);
                this.beneficiarios.update((lista) => lista.map((x) => (x.id === b.id ? { ...x, status: r.status } : x)));
            },
            error: (e) => this.notify.erro(e)
        });
    }

    excluir(b: Beneficiario): void {
        this.notify.confirmar(
            `Excluir o beneficiário <b>${b.nome}</b>?`,
            () =>
                this.service.excluir(b.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.beneficiarios.update((lista) => lista.filter((x) => x.id !== b.id));
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Excluir' }
        );
    }

    severidade(status: string): 'success' | 'secondary' | 'warn' {
        return status === 'ativo' ? 'success' : status === 'pendente' ? 'warn' : 'secondary';
    }

}
