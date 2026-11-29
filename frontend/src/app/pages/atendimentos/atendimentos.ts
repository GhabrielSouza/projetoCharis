import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TableModule } from 'primeng/table';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { TooltipModule } from 'primeng/tooltip';
import { Agendamento, Atendimento, ResumoAtendimentos, StatusAgendamento } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { AgendamentoService, AtendimentoService } from '@/app/core/services/recursos.service';
import { fromApiDate } from '@/app/core/utils';
import { AgendamentoForm } from './agendamento-form';
import { AtendimentoForm } from './atendimento-form';

@Component({
    selector: 'app-atendimentos',
    standalone: true,
    imports: [
        TabsModule,
        TableModule,
        ButtonModule,
        TagModule,
        TooltipModule,
        DialogModule,
        TextareaModule,
        InputTextModule,
        IconFieldModule,
        InputIconModule,
        SelectButtonModule,
        FormsModule,
        DatePipe,
        AgendamentoForm,
        AtendimentoForm
    ],
    template: `
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h1 class="page-title">Atendimentos</h1>
            <div class="flex gap-2">
                <p-button label="Novo agendamento" icon="pi pi-calendar-plus" severity="secondary" (onClick)="novoAgendamento()" />
                <p-button label="Registrar atendimento" icon="pi pi-plus" (onClick)="novoAtendimento()" />
            </div>
        </div>

        <div class="grid grid-cols-12 gap-6 mb-6">
            @for (c of cards; track c.chave) {
                <div class="col-span-6 xl:col-span-3">
                    <div class="card mb-0 flex items-center justify-between">
                        <div>
                            <span class="block text-muted-color font-medium mb-2">{{ c.titulo }}</span>
                            <span class="text-2xl font-medium">{{ resumo()?.[c.chave] ?? '—' }}</span>
                        </div>
                        <i class="pi {{ c.icone }} text-3xl! text-primary"></i>
                    </div>
                </div>
            }
        </div>

        <div class="card">
            <p-tabs value="agendamentos">
                <p-tablist>
                    <p-tab value="agendamentos"><i class="pi pi-calendar mr-2"></i>Agendamentos</p-tab>
                    <p-tab value="realizados"><i class="pi pi-check-square mr-2"></i>Atendimentos realizados</p-tab>
                </p-tablist>
                <p-tabpanels>
                    <!-- AGENDAMENTOS -->
                    <p-tabpanel value="agendamentos">
                        <div class="mb-4">
                            <p-selectbutton [options]="filtrosAgendamento" [ngModel]="statusAgendamento()" (ngModelChange)="trocarStatus($event)" optionLabel="label" optionValue="value" [allowEmpty]="false" />
                        </div>
                        <p-table [value]="agendamentos()" [loading]="carregandoAgendamentos()" [paginator]="true" [rows]="10" [rowHover]="true" [tableStyle]="{ 'min-width': '60rem' }">
                            <ng-template #header>
                                <tr>
                                    <th pSortableColumn="data_hora_agendamento">Data <p-sortIcon field="data_hora_agendamento" /></th>
                                    <th>Beneficiário</th>
                                    <th>Profissional</th>
                                    <th>Área / Tipo</th>
                                    <th>Status</th>
                                    <th style="width: 12rem"></th>
                                </tr>
                            </ng-template>
                            <ng-template #body let-a>
                                <tr>
                                    <td class="whitespace-nowrap">{{ data(a.data_hora_agendamento) | date: "dd/MM/yyyy 'às' HH:mm" }}</td>
                                    <td>{{ a.beneficiario?.nome }}</td>
                                    <td>{{ a.profissional?.nome_completo }}</td>
                                    <td>{{ a.area_atendimento?.nome_area }} <span class="text-muted-color">· {{ a.tipo_de_atendimento?.nome }}</span></td>
                                    <td><p-tag [value]="a.status_agendamento" [severity]="severidade(a.status_agendamento)" /></td>
                                    <td class="text-right whitespace-nowrap">
                                        <p-button icon="pi pi-file-pdf" [rounded]="true" [text]="true" pTooltip="Prontuário (PDF)" (onClick)="prontuario(a)" />
                                        @if (a.status_agendamento === 'pendente') {
                                            <p-button icon="pi pi-check" [rounded]="true" [text]="true" severity="success" pTooltip="Confirmar realização" (onClick)="abrirConfirmacao(a)" />
                                            <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" pTooltip="Editar" (onClick)="editarAgendamento(a)" />
                                            <p-button icon="pi pi-times" [rounded]="true" [text]="true" severity="danger" pTooltip="Cancelar" (onClick)="cancelar(a)" />
                                        }
                                    </td>
                                </tr>
                            </ng-template>
                            <ng-template #emptymessage>
                                <tr><td colspan="6" class="text-center text-muted-color py-6">Nenhum agendamento.</td></tr>
                            </ng-template>
                        </p-table>
                    </p-tabpanel>

                    <!-- REALIZADOS -->
                    <p-tabpanel value="realizados">
                        <p-table #dt [value]="atendimentos()" [loading]="carregandoAtendimentos()" [paginator]="true" [rows]="10" [rowHover]="true" [globalFilterFields]="['beneficiario.nome', 'profissional.nome_completo', 'descricao_atendimento']" [tableStyle]="{ 'min-width': '60rem' }">
                            <ng-template #caption>
                                <div class="flex justify-end">
                                    <p-iconfield>
                                        <p-inputicon styleClass="pi pi-search" />
                                        <input pInputText type="text" (input)="dt.filterGlobal($any($event.target).value, 'contains')" placeholder="Buscar..." />
                                    </p-iconfield>
                                </div>
                            </ng-template>
                            <ng-template #header>
                                <tr>
                                    <th pSortableColumn="data_hora_atendimento">Data <p-sortIcon field="data_hora_atendimento" /></th>
                                    <th>Beneficiário</th>
                                    <th>Profissional</th>
                                    <th>Área / Tipo</th>
                                    <th>Descrição</th>
                                    <th style="width: 8rem"></th>
                                </tr>
                            </ng-template>
                            <ng-template #body let-a>
                                <tr>
                                    <td class="whitespace-nowrap">{{ data(a.data_hora_atendimento) | date: 'dd/MM/yyyy HH:mm' }}</td>
                                    <td>{{ a.beneficiario?.nome }}</td>
                                    <td>{{ a.profissional?.nome_completo }}</td>
                                    <td>{{ a.area_atendimento?.nome_area }} <span class="text-muted-color">· {{ a.tipo_de_atendimento?.nome }}</span></td>
                                    <td class="max-w-80 truncate" [pTooltip]="a.descricao_atendimento">{{ a.descricao_atendimento }}</td>
                                    <td class="text-right whitespace-nowrap">
                                        <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" pTooltip="Editar" (onClick)="editarAtendimento(a)" />
                                        <p-button icon="pi pi-trash" [rounded]="true" [text]="true" severity="danger" pTooltip="Excluir" (onClick)="excluirAtendimento(a)" />
                                    </td>
                                </tr>
                            </ng-template>
                            <ng-template #emptymessage>
                                <tr><td colspan="6" class="text-center text-muted-color py-6">Nenhum atendimento registrado.</td></tr>
                            </ng-template>
                        </p-table>
                    </p-tabpanel>
                </p-tabpanels>
            </p-tabs>
        </div>

        <app-agendamento-form [(visible)]="dialogoAgendamento" [agendamento]="agendamentoSelecionado()" (salvo)="recarregar()" />
        <app-atendimento-form [(visible)]="dialogoAtendimento" [atendimento]="atendimentoSelecionado()" (salvo)="recarregar()" />

        <p-dialog header="Confirmar atendimento" [(visible)]="dialogoConfirmacao" [modal]="true" [style]="{ width: '32rem' }">
            <p class="mt-0">
                Confirmar que <b>{{ paraConfirmar()?.beneficiario?.nome }}</b> foi atendido(a) por <b>{{ paraConfirmar()?.profissional?.nome_completo }}</b>? Um atendimento realizado será registrado.
            </p>
            <label for="desc-conf" class="info-label">Descrição (opcional)</label>
            <textarea pTextarea id="desc-conf" [(ngModel)]="descricaoConfirmacao" rows="3" class="w-full" placeholder="Atendimento realizado conforme agendamento."></textarea>
            <ng-template #footer>
                <p-button label="Voltar" text (click)="dialogoConfirmacao.set(false)" />
                <p-button label="Confirmar" icon="pi pi-check" severity="success" [loading]="confirmando()" (onClick)="confirmar()" />
            </ng-template>
        </p-dialog>
    `
})
export class Atendimentos implements OnInit {
    private agendamentoService = inject(AgendamentoService);
    private atendimentoService = inject(AtendimentoService);
    private notify = inject(NotifyService);

    cards: { chave: keyof ResumoAtendimentos; titulo: string; icone: string }[] = [
        { chave: 'hoje', titulo: 'Atendimentos hoje', icone: 'pi-sun' },
        { chave: 'semana', titulo: 'Nesta semana', icone: 'pi-calendar' },
        { chave: 'agendamentos_pendentes', titulo: 'Agendamentos pendentes', icone: 'pi-clock' },
        { chave: 'agendamentos_cancelados', titulo: 'Cancelamentos', icone: 'pi-times-circle' }
    ];

    filtrosAgendamento = [
        { label: 'Pendentes', value: 'pendente' },
        { label: 'Realizados', value: 'realizado' },
        { label: 'Cancelados', value: 'cancelado' },
        { label: 'Todos', value: 'todos' }
    ];

    resumo = signal<ResumoAtendimentos | null>(null);
    agendamentos = signal<Agendamento[]>([]);
    atendimentos = signal<Atendimento[]>([]);
    statusAgendamento = signal<StatusAgendamento | 'todos'>('pendente');
    carregandoAgendamentos = signal(true);
    carregandoAtendimentos = signal(true);

    dialogoAgendamento = signal(false);
    dialogoAtendimento = signal(false);
    agendamentoSelecionado = signal<Agendamento | null>(null);
    atendimentoSelecionado = signal<Atendimento | null>(null);

    dialogoConfirmacao = signal(false);
    paraConfirmar = signal<Agendamento | null>(null);
    descricaoConfirmacao = '';
    confirmando = signal(false);

    data = fromApiDate;

    ngOnInit(): void {
        this.recarregar();
    }

    recarregar(): void {
        this.carregarResumo();
        this.carregarAgendamentos();
        this.carregarAtendimentos();
    }

    trocarStatus(status: StatusAgendamento | 'todos'): void {
        this.statusAgendamento.set(status);
        this.carregarAgendamentos();
    }

    novoAgendamento(): void {
        this.agendamentoSelecionado.set(null);
        this.dialogoAgendamento.set(true);
    }

    editarAgendamento(a: Agendamento): void {
        this.agendamentoSelecionado.set(a);
        this.dialogoAgendamento.set(true);
    }

    novoAtendimento(): void {
        this.atendimentoSelecionado.set(null);
        this.dialogoAtendimento.set(true);
    }

    editarAtendimento(a: Atendimento): void {
        this.atendimentoSelecionado.set(a);
        this.dialogoAtendimento.set(true);
    }

    abrirConfirmacao(a: Agendamento): void {
        this.paraConfirmar.set(a);
        this.descricaoConfirmacao = '';
        this.dialogoConfirmacao.set(true);
    }

    confirmar(): void {
        const a = this.paraConfirmar();
        if (!a) return;
        this.confirmando.set(true);
        this.agendamentoService.confirmar(a.id, this.descricaoConfirmacao || undefined).subscribe({
            next: (r) => {
                this.notify.sucesso(r.message);
                this.confirmando.set(false);
                this.dialogoConfirmacao.set(false);
                this.recarregar();
            },
            error: (e) => {
                this.notify.erro(e);
                this.confirmando.set(false);
            }
        });
    }

    cancelar(a: Agendamento): void {
        this.notify.confirmar(
            `Cancelar o agendamento de <b>${a.beneficiario?.nome}</b>?`,
            () =>
                this.agendamentoService.cancelar(a.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.recarregar();
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Cancelar agendamento' }
        );
    }

    excluirAtendimento(a: Atendimento): void {
        this.notify.confirmar(
            `Excluir o atendimento de <b>${a.beneficiario?.nome}</b>?`,
            () =>
                this.atendimentoService.excluir(a.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.recarregar();
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Excluir' }
        );
    }

    prontuario(a: Agendamento): void {
        this.agendamentoService.prontuario(a.id).subscribe({ error: (e) => this.notify.erro(e) });
    }

    severidade(s: StatusAgendamento): 'success' | 'danger' | 'warn' {
        return s === 'realizado' ? 'success' : s === 'cancelado' ? 'danger' : 'warn';
    }

    private carregarResumo(): void {
        this.atendimentoService.resumo().subscribe({ next: (r) => this.resumo.set(r), error: (e) => this.notify.erro(e) });
    }

    private carregarAgendamentos(): void {
        this.carregandoAgendamentos.set(true);
        this.agendamentoService.listarPorStatus(this.statusAgendamento()).subscribe({
            next: (l) => {
                this.agendamentos.set(l);
                this.carregandoAgendamentos.set(false);
            },
            error: (e) => {
                this.notify.erro(e);
                this.carregandoAgendamentos.set(false);
            }
        });
    }

    private carregarAtendimentos(): void {
        this.carregandoAtendimentos.set(true);
        this.atendimentoService.listar().subscribe({
            next: (l) => {
                this.atendimentos.set(l);
                this.carregandoAtendimentos.set(false);
            },
            error: (e) => {
                this.notify.erro(e);
                this.carregandoAtendimentos.set(false);
            }
        });
    }
}
