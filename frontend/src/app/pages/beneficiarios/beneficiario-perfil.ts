import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ChipModule } from 'primeng/chip';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';
import { Beneficiario } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { BeneficiarioService, RelatorioService } from '@/app/core/services/recursos.service';
import { fromApiDate, idade } from '@/app/core/utils';
import { BeneficiarioForm } from './beneficiario-form';

@Component({
    selector: 'app-beneficiario-perfil',
    standalone: true,
    imports: [RouterModule, ButtonModule, TagModule, TabsModule, TableModule, ChipModule, SkeletonModule, DatePipe, BeneficiarioForm],
    template: `
        <div class="mb-4">
            <p-button label="Beneficiários" icon="pi pi-arrow-left" [text]="true" routerLink="/beneficiarios" />
        </div>

        @if (b(); as b) {
            <div class="card">
                <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
                    <div>
                        <h1 class="page-title mb-2">{{ b.nome }}</h1>
                        <div class="flex flex-wrap items-center gap-3 text-muted-color">
                            <p-tag [value]="b.status" [severity]="b.status === 'ativo' ? 'success' : 'secondary'" />
                            <span>CPF {{ b.cpf }}</span>
                            <span>{{ idade(b.data_nascimento) }} anos</span>
                        </div>
                    </div>
                    <div class="flex gap-2">
                        <p-button label="Relatório de atendimentos" icon="pi pi-file-pdf" severity="secondary" [outlined]="true" [loading]="baixando()" (onClick)="relatorio(b.id)" />
                        <p-button label="Editar" icon="pi pi-pencil" (onClick)="dialogo.set(true)" />
                    </div>
                </div>

                <div class="grid grid-cols-12 gap-6">
                    <div class="col-span-12 md:col-span-6 lg:col-span-3"><span class="info-label">Nascimento</span>{{ data(b.data_nascimento) | date: 'dd/MM/yyyy' }}</div>
                    <div class="col-span-12 md:col-span-6 lg:col-span-3"><span class="info-label">Sexo</span>{{ b.sexo }}</div>
                    <div class="col-span-12 md:col-span-6 lg:col-span-3"><span class="info-label">Telefone</span>{{ b.telefone || '—' }}</div>
                    <div class="col-span-12 md:col-span-6 lg:col-span-3"><span class="info-label">E-mail</span>{{ b.email || '—' }}</div>
                    <div class="col-span-12 md:col-span-6 lg:col-span-6">
                        <span class="info-label">Endereço</span>
                        {{ b.endereco_logradouro }}, {{ b.endereco_numero }}{{ b.endereco_complemento ? ' - ' + b.endereco_complemento : '' }} · {{ b.endereco_bairro }} · {{ b.cidade?.nome }}/{{ b.cidade?.estado?.sigla }} · CEP {{ b.cep }}
                    </div>
                    <div class="col-span-12 md:col-span-6 lg:col-span-3"><span class="info-label">Escolaridade</span>{{ b.escolaridade || '—' }}</div>
                    <div class="col-span-12 md:col-span-6 lg:col-span-3"><span class="info-label">Ocupação</span>{{ b.ocupacao || '—' }}</div>
                    <div class="col-span-12 md:col-span-6 lg:col-span-3"><span class="info-label">CadÚnico</span>{{ b.cadunico || '—' }}</div>
                    <div class="col-span-12 md:col-span-6 lg:col-span-9">
                        <span class="info-label">Limitações</span>
                        <div class="flex flex-wrap gap-2">
                            @for (l of b.limitacoes ?? []; track l) {
                                <p-chip [label]="l" />
                            }
                            @if (b.outras_limitacoes) {
                                <p-chip [label]="b.outras_limitacoes" />
                            }
                            @if (!b.limitacoes?.length && !b.outras_limitacoes) {
                                <span>Nenhuma</span>
                            }
                        </div>
                    </div>
                    <div class="col-span-12 md:col-span-6"><span class="info-label">Salas de aula</span>
                        @for (s of b.salas ?? []; track s.id; let last = $last) {
                            <a [routerLink]="['/salas', s.id]" class="text-primary">{{ s.nome }}</a>{{ last ? '' : ', ' }}
                        } @empty { — }
                    </div>
                    @if (b.observacoes) {
                        <div class="col-span-12"><span class="info-label">Observações</span>{{ b.observacoes }}</div>
                    }
                </div>
            </div>

            <div class="card">
                <p-tabs value="atendimentos">
                    <p-tablist>
                        <p-tab value="atendimentos">Atendimentos ({{ b.atendimentos_realizados?.length ?? 0 }})</p-tab>
                        <p-tab value="agendamentos">Agendamentos ({{ b.agendamentos?.length ?? 0 }})</p-tab>
                        <p-tab value="cestas">Cestas ({{ b.cestas_basicas_entregues?.length ?? 0 }})</p-tab>
                    </p-tablist>
                    <p-tabpanels>
                        <p-tabpanel value="atendimentos">
                            <p-table [value]="b.atendimentos_realizados ?? []" [paginator]="true" [rows]="10" [tableStyle]="{ 'min-width': '40rem' }">
                                <ng-template #header>
                                    <tr><th>Data</th><th>Profissional</th><th>Área</th><th>Tipo</th><th>Descrição</th></tr>
                                </ng-template>
                                <ng-template #body let-a>
                                    <tr>
                                        <td class="whitespace-nowrap">{{ data(a.data_hora_atendimento) | date: 'dd/MM/yyyy HH:mm' }}</td>
                                        <td>{{ a.profissional?.nome_completo }}</td>
                                        <td>{{ a.area_atendimento?.nome_area }}</td>
                                        <td>{{ a.tipo_de_atendimento?.nome }}</td>
                                        <td>{{ a.descricao_atendimento }}</td>
                                    </tr>
                                </ng-template>
                                <ng-template #emptymessage><tr><td colspan="5" class="text-muted-color">Nenhum atendimento.</td></tr></ng-template>
                            </p-table>
                        </p-tabpanel>
                        <p-tabpanel value="agendamentos">
                            <p-table [value]="b.agendamentos ?? []" [paginator]="true" [rows]="10" [tableStyle]="{ 'min-width': '40rem' }">
                                <ng-template #header>
                                    <tr><th>Data</th><th>Profissional</th><th>Tipo</th><th>Status</th></tr>
                                </ng-template>
                                <ng-template #body let-a>
                                    <tr>
                                        <td class="whitespace-nowrap">{{ data(a.data_hora_agendamento) | date: 'dd/MM/yyyy HH:mm' }}</td>
                                        <td>{{ a.profissional?.nome_completo }}</td>
                                        <td>{{ a.tipo_de_atendimento?.nome }}</td>
                                        <td><p-tag [value]="a.status_agendamento" [severity]="a.status_agendamento === 'realizado' ? 'success' : a.status_agendamento === 'cancelado' ? 'danger' : 'warn'" /></td>
                                    </tr>
                                </ng-template>
                                <ng-template #emptymessage><tr><td colspan="4" class="text-muted-color">Nenhum agendamento.</td></tr></ng-template>
                            </p-table>
                        </p-tabpanel>
                        <p-tabpanel value="cestas">
                            <p-table [value]="b.cestas_basicas_entregues ?? []" [paginator]="true" [rows]="10">
                                <ng-template #header>
                                    <tr><th>Data da entrega</th><th>Quantidade</th><th>Observações</th></tr>
                                </ng-template>
                                <ng-template #body let-c>
                                    <tr>
                                        <td>{{ data(c.data_entrega) | date: 'dd/MM/yyyy' }}</td>
                                        <td>{{ c.quantidade }}</td>
                                        <td>{{ c.observacoes || '—' }}</td>
                                    </tr>
                                </ng-template>
                                <ng-template #emptymessage><tr><td colspan="3" class="text-muted-color">Nenhuma cesta entregue.</td></tr></ng-template>
                            </p-table>
                        </p-tabpanel>
                    </p-tabpanels>
                </p-tabs>
            </div>

            <app-beneficiario-form [(visible)]="dialogo" [beneficiario]="b" (salvo)="carregar()" />
        } @else {
            <div class="card"><p-skeleton height="12rem" /></div>
        }
    `
})
export class BeneficiarioPerfil {
    private service = inject(BeneficiarioService);
    private relatorios = inject(RelatorioService);
    private notify = inject(NotifyService);

    /** Vem da rota (:id) via withComponentInputBinding. */
    id = input.required<string>();

    b = signal<Beneficiario | null>(null);
    dialogo = signal(false);
    baixando = signal(false);

    idade = idade;
    data = fromApiDate;

    constructor() {
        effect(() => this.carregar());
    }

    carregar(): void {
        this.service.buscar(Number(this.id())).subscribe({
            next: (b) => this.b.set(b),
            error: (e) => this.notify.erro(e)
        });
    }

    relatorio(id: number): void {
        this.baixando.set(true);
        this.relatorios.atendimentosPorBeneficiario(id).subscribe({
            next: () => this.baixando.set(false),
            error: (e) => {
                this.notify.erro(e);
                this.baixando.set(false);
            }
        });
    }
}
