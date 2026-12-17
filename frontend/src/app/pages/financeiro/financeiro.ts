import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { ChartModule } from 'primeng/chart';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MenuModule } from 'primeng/menu';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TableModule } from 'primeng/table';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { CategoriaFinanceira, Lancamento, ResumoFinanceiro, TipoLancamento } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { FinanceiroService } from '@/app/core/services/recursos.service';
import { fromApiDate, toApiDate } from '@/app/core/utils';
import { LayoutService } from '@/app/layout/service/layout.service';
import { CategoriasFinanceiras } from './categorias-financeiras';
import { LancamentoForm } from './lancamento-form';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

@Component({
    selector: 'app-financeiro',
    standalone: true,
    imports: [
        TabsModule,
        TableModule,
        ButtonModule,
        TagModule,
        TooltipModule,
        SelectModule,
        SelectButtonModule,
        DatePickerModule,
        InputTextModule,
        IconFieldModule,
        InputIconModule,
        DialogModule,
        ChartModule,
        MenuModule,
        FormsModule,
        CurrencyPipe,
        DatePipe,
        LancamentoForm,
        CategoriasFinanceiras
    ],
    template: `
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h1 class="page-title">Financeiro</h1>
            <div class="flex flex-wrap gap-2">
                <p-select [options]="anos" [ngModel]="ano()" (ngModelChange)="ano.set($event)" styleClass="w-32" />
                <p-button label="Relatório" icon="pi pi-file-pdf" severity="secondary" [outlined]="true" (onClick)="dialogoRelatorio.set(true)" />
                <p-button label="Nova receita" icon="pi pi-arrow-down-left" severity="success" (onClick)="novo('receita')" />
                <p-button label="Nova despesa" icon="pi pi-arrow-up-right" severity="danger" (onClick)="novo('despesa')" />
            </div>
        </div>

        <!-- Indicadores -->
        <div class="grid grid-cols-12 gap-6 mb-6">
            <div class="col-span-12 md:col-span-6 xl:col-span-3">
                <div class="card mb-0 h-full">
                    <span class="block text-muted-color font-medium mb-3">Saldo em caixa</span>
                    <div class="text-2xl font-semibold" [class.text-red-500]="(resumo()?.saldo_atual ?? 0) < 0">{{ resumo()?.saldo_atual ?? 0 | currency: 'BRL' }}</div>
                    <span class="text-muted-color text-sm">tudo que já foi recebido menos o que já foi pago</span>
                </div>
            </div>
            <div class="col-span-12 md:col-span-6 xl:col-span-3">
                <div class="card mb-0 h-full">
                    <span class="block text-muted-color font-medium mb-3">Resultado de {{ ano() }}</span>
                    <div class="text-2xl font-semibold" [class.text-green-600]="(resumo()?.resultado_ano ?? 0) >= 0" [class.text-red-500]="(resumo()?.resultado_ano ?? 0) < 0">
                        {{ resumo()?.resultado_ano ?? 0 | currency: 'BRL' }}
                    </div>
                    <span class="text-sm"><span class="text-green-600">+{{ resumo()?.receitas_ano ?? 0 | currency: 'BRL' }}</span> · <span class="text-red-500">-{{ resumo()?.despesas_ano ?? 0 | currency: 'BRL' }}</span></span>
                </div>
            </div>
            <div class="col-span-12 md:col-span-6 xl:col-span-3">
                <div class="card mb-0 h-full">
                    <span class="block text-muted-color font-medium mb-3">A receber</span>
                    <div class="text-2xl font-semibold text-green-600">{{ resumo()?.a_receber ?? 0 | currency: 'BRL' }}</div>
                    <span class="text-muted-color text-sm">receitas pendentes</span>
                </div>
            </div>
            <div class="col-span-12 md:col-span-6 xl:col-span-3">
                <div class="card mb-0 h-full">
                    <span class="block text-muted-color font-medium mb-3">A pagar</span>
                    <div class="text-2xl font-semibold text-red-500">{{ resumo()?.a_pagar ?? 0 | currency: 'BRL' }}</div>
                    @if (resumo()?.vencidos) {
                        <a class="text-sm text-orange-500 font-medium cursor-pointer" (click)="verVencidos()"><i class="pi pi-exclamation-triangle mr-1"></i>{{ resumo()?.vencidos }} lançamento(s) vencido(s)</a>
                    } @else {
                        <span class="text-muted-color text-sm">nenhum vencido</span>
                    }
                </div>
            </div>
        </div>

        <div class="card">
            <p-tabs [(value)]="aba">
                <p-tablist>
                    <p-tab value="lancamentos"><i class="pi pi-list mr-2"></i>Lançamentos</p-tab>
                    <p-tab value="graficos"><i class="pi pi-chart-bar mr-2"></i>Gráficos</p-tab>
                    <p-tab value="categorias"><i class="pi pi-tags mr-2"></i>Categorias</p-tab>
                </p-tablist>
                <p-tabpanels>
                    <!-- LANÇAMENTOS -->
                    <p-tabpanel value="lancamentos">
                        <div class="flex flex-wrap items-end gap-3 mb-4">
                            <p-selectbutton [options]="filtroTipos" [ngModel]="filtroTipo()" (ngModelChange)="filtroTipo.set($event)" optionLabel="label" optionValue="value" [allowEmpty]="false" />
                            <p-select [options]="filtroStatusOpcoes" [ngModel]="filtroStatus()" (ngModelChange)="filtroStatus.set($event)" optionLabel="label" optionValue="value" placeholder="Situação" [showClear]="true" styleClass="w-44" />
                            <p-datepicker [ngModel]="filtroPeriodo()" (ngModelChange)="filtroPeriodo.set($event)" selectionMode="range" dateFormat="dd/mm/yy" placeholder="Período (competência)" [showIcon]="true" [showButtonBar]="true" [readonlyInput]="true" styleClass="w-64" />
                            <p-iconfield class="grow">
                                <p-inputicon styleClass="pi pi-search" />
                                <input pInputText type="text" class="w-full" [ngModel]="busca()" (ngModelChange)="busca.set($event)" placeholder="Descrição, favorecido, documento..." />
                            </p-iconfield>
                        </div>

                        <p-table [value]="lancamentos()" [loading]="carregando()" [paginator]="true" [rows]="15" [rowsPerPageOptions]="[15, 30, 60]" [rowHover]="true" [tableStyle]="{ 'min-width': '70rem' }">
                            <ng-template #header>
                                <tr>
                                    <th pSortableColumn="data_lancamento">Data <p-sortIcon field="data_lancamento" /></th>
                                    <th>Descrição</th>
                                    <th pSortableColumn="categoria.nome">Categoria <p-sortIcon field="categoria.nome" /></th>
                                    <th pSortableColumn="data_vencimento">Vencimento <p-sortIcon field="data_vencimento" /></th>
                                    <th>Situação</th>
                                    <th pSortableColumn="valor" class="text-right">Valor <p-sortIcon field="valor" /></th>
                                    <th style="width: 11rem"></th>
                                </tr>
                            </ng-template>
                            <ng-template #body let-l>
                                <tr [class.opacity-50]="l.status === 'cancelado'">
                                    <td class="whitespace-nowrap">{{ data(l.data_lancamento) | date: 'dd/MM/yyyy' }}</td>
                                    <td>
                                        <div class="font-medium">{{ l.descricao }}</div>
                                        <div class="text-muted-color text-sm">{{ l.favorecido }}{{ l.documento ? ' · Doc ' + l.documento : '' }}</div>
                                    </td>
                                    <td>{{ l.categoria?.nome }}</td>
                                    <td class="whitespace-nowrap" [class.text-orange-500]="l.vencido">{{ l.data_vencimento ? (data(l.data_vencimento) | date: 'dd/MM/yyyy') : '—' }}</td>
                                    <td>
                                        <p-tag [value]="rotuloStatus(l)" [severity]="severidade(l)" />
                                        @if (l.status === 'pago') {
                                            <div class="text-muted-color text-xs mt-1">{{ data(l.data_pagamento) | date: 'dd/MM/yy' }}{{ l.forma_pagamento ? ' · ' + l.forma_pagamento : '' }}</div>
                                        }
                                    </td>
                                    <td class="text-right font-semibold whitespace-nowrap" [class.text-green-600]="l.tipo === 'receita'" [class.text-red-500]="l.tipo === 'despesa'">
                                        {{ l.tipo === 'despesa' ? '-' : '+' }}{{ +l.valor | currency: 'BRL' }}
                                    </td>
                                    <td class="text-right whitespace-nowrap">
                                        @if (l.status === 'pendente') {
                                            <p-button icon="pi pi-check" [rounded]="true" [text]="true" severity="success" [pTooltip]="l.tipo === 'receita' ? 'Registrar recebimento' : 'Registrar pagamento'" [ariaLabel]="l.tipo === 'receita' ? 'Registrar recebimento' : 'Registrar pagamento'" (onClick)="abrirBaixa(l)" />
                                        }
                                        <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" pTooltip="Editar" ariaLabel="Editar" (onClick)="editar(l)" />
                                        <p-button icon="pi pi-ellipsis-v" [rounded]="true" [text]="true" severity="secondary" ariaLabel="Mais ações" (onClick)="selecionado.set(l); menuAcoes.toggle($event)" />
                                    </td>
                                </tr>
                            </ng-template>
                            <ng-template #footer>
                                <tr>
                                    <td colspan="5" class="text-right">Total filtrado (exceto cancelados)</td>
                                    <td class="text-right font-bold whitespace-nowrap" [class.text-red-500]="totalFiltrado() < 0">{{ totalFiltrado() | currency: 'BRL' }}</td>
                                    <td></td>
                                </tr>
                            </ng-template>
                            <ng-template #emptymessage>
                                <tr><td colspan="7" class="text-center text-muted-color py-6">Nenhum lançamento encontrado.</td></tr>
                            </ng-template>
                        </p-table>
                        <p-menu #menuAcoes [model]="acoes" [popup]="true" appendTo="body" />
                    </p-tabpanel>

                    <!-- GRÁFICOS -->
                    <p-tabpanel value="graficos">
                        <div class="grid grid-cols-12 gap-6">
                            <div class="col-span-12">
                                <div class="font-semibold text-lg mb-3">Receitas x despesas realizadas em {{ ano() }}</div>
                                <p-chart type="bar" [data]="graficoMensal()" [options]="opcoesBarras()" height="20rem" />
                            </div>
                            <div class="col-span-12 lg:col-span-6">
                                <div class="font-semibold text-lg mb-3">Despesas por categoria</div>
                                <p-chart type="doughnut" [data]="graficoCategorias('despesa')" [options]="opcoesPizza()" height="18rem" />
                            </div>
                            <div class="col-span-12 lg:col-span-6">
                                <div class="font-semibold text-lg mb-3">Receitas por categoria</div>
                                <p-chart type="doughnut" [data]="graficoCategorias('receita')" [options]="opcoesPizza()" height="18rem" />
                            </div>
                        </div>
                    </p-tabpanel>

                    <!-- CATEGORIAS -->
                    <p-tabpanel value="categorias">
                        <app-categorias-financeiras [categorias]="categorias()" (alterado)="carregarCategorias()" />
                    </p-tabpanel>
                </p-tabpanels>
            </p-tabs>
        </div>

        <app-lancamento-form
            [(visible)]="dialogoLancamento"
            [lancamento]="editando()"
            [tipoInicial]="tipoNovo()"
            [categorias]="categorias()"
            [formasPagamento]="resumo()?.formas_pagamento ?? []"
            (salvo)="recarregar()"
        />

        <!-- Baixa (pagamento / recebimento) -->
        <p-dialog [header]="selecionado()?.tipo === 'receita' ? 'Registrar recebimento' : 'Registrar pagamento'" [(visible)]="dialogoBaixa" [modal]="true" [focusOnShow]="false" [style]="{ width: '28rem' }">
            <p class="mt-0">
                <b>{{ selecionado()?.descricao }}</b> — {{ +(selecionado()?.valor ?? 0) | currency: 'BRL' }}
            </p>
            <div class="flex flex-col gap-4">
                <div>
                    <label for="baixa-data" class="info-label">Data</label>
                    <p-datepicker inputId="baixa-data" [(ngModel)]="baixaData" dateFormat="dd/mm/yy" [maxDate]="hoje" [showIcon]="true" styleClass="w-full" appendTo="body" />
                </div>
                <div>
                    <label for="baixa-forma" class="info-label">Forma de pagamento</label>
                    <p-select inputId="baixa-forma" [(ngModel)]="baixaForma" [options]="resumo()?.formas_pagamento ?? []" [showClear]="true" placeholder="—" styleClass="w-full" appendTo="body" />
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Voltar" text (click)="dialogoBaixa.set(false)" />
                <p-button label="Confirmar" icon="pi pi-check" severity="success" [loading]="processando()" (onClick)="confirmarBaixa()" />
            </ng-template>
        </p-dialog>

        <!-- Relatório -->
        <p-dialog header="Relatório financeiro (PDF)" [(visible)]="dialogoRelatorio" [modal]="true" [focusOnShow]="false" [style]="{ width: '30rem' }">
            <div class="flex flex-col gap-4">
                <div>
                    <label for="rel-periodo" class="info-label">Período (competência) *</label>
                    <p-datepicker inputId="rel-periodo" [(ngModel)]="relPeriodo" selectionMode="range" dateFormat="dd/mm/yy" [showIcon]="true" [readonlyInput]="true" styleClass="w-full" appendTo="body" />
                </div>
                <div>
                    <label for="rel-tipo" class="info-label">Tipo</label>
                    <p-select inputId="rel-tipo" [(ngModel)]="relTipo" [options]="filtroTipos.slice(1)" optionLabel="label" optionValue="value" [showClear]="true" placeholder="Receitas e despesas" styleClass="w-full" appendTo="body" />
                </div>
                <div>
                    <label for="rel-status" class="info-label">Situação</label>
                    <p-select inputId="rel-status" [(ngModel)]="relStatus" [options]="filtroStatusOpcoes" optionLabel="label" optionValue="value" [showClear]="true" placeholder="Todas" styleClass="w-full" appendTo="body" />
                </div>
            </div>
            <ng-template #footer>
                <p-button label="Cancelar" text (click)="dialogoRelatorio.set(false)" />
                <p-button label="Gerar PDF" icon="pi pi-file-pdf" [disabled]="!relPeriodo?.[1]" [loading]="processando()" (onClick)="gerarRelatorio()" />
            </ng-template>
        </p-dialog>
    `
})
export class Financeiro {
    private service = inject(FinanceiroService);
    private notify = inject(NotifyService);
    private layout = inject(LayoutService);

    anos = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
    ano = signal(this.anos[0]);
    aba = 'lancamentos';
    hoje = new Date();

    resumo = signal<ResumoFinanceiro | null>(null);
    lancamentos = signal<Lancamento[]>([]);
    categorias = signal<CategoriaFinanceira[]>([]);
    carregando = signal(true);
    processando = signal(false);

    // filtros
    filtroTipos = [
        { label: 'Todos', value: '' },
        { label: 'Receitas', value: 'receita' },
        { label: 'Despesas', value: 'despesa' }
    ];
    filtroStatusOpcoes = [
        { label: 'Pendentes', value: 'pendente' },
        { label: 'Vencidos', value: 'vencido' },
        { label: 'Pagos / recebidos', value: 'pago' },
        { label: 'Cancelados', value: 'cancelado' }
    ];
    filtroTipo = signal('');
    filtroStatus = signal<string | null>(null);
    filtroPeriodo = signal<Date[] | null>(null);
    busca = signal('');

    // diálogos
    dialogoLancamento = signal(false);
    dialogoBaixa = signal(false);
    dialogoRelatorio = signal(false);
    editando = signal<Lancamento | null>(null);
    selecionado = signal<Lancamento | null>(null);
    tipoNovo = signal<TipoLancamento>('despesa');
    baixaData: Date | null = new Date();
    baixaForma: string | null = null;
    relPeriodo: Date[] | null = null;
    relTipo: string | null = null;
    relStatus: string | null = null;

    acoes = [
        { label: 'Cancelar lançamento', icon: 'pi pi-ban', command: () => this.cancelar(this.selecionado()!) },
        { label: 'Excluir', icon: 'pi pi-trash', command: () => this.excluir(this.selecionado()!) }
    ];

    totalFiltrado = computed(() =>
        this.lancamentos()
            .filter((l) => l.status !== 'cancelado')
            .reduce((s, l) => s + (l.tipo === 'receita' ? 1 : -1) * Number(l.valor), 0)
    );

    data = fromApiDate;

    constructor() {
        effect(() => this.carregarResumo(this.ano()));

        // Recarrega a lista quando um filtro muda (busca com pequeno atraso).
        let timer: ReturnType<typeof setTimeout> | undefined;
        effect(() => {
            const params = {
                tipo: this.filtroTipo(),
                status: this.filtroStatus(),
                data_inicio: toApiDate(this.filtroPeriodo()?.[0]),
                data_fim: toApiDate(this.filtroPeriodo()?.[1] ?? this.filtroPeriodo()?.[0]),
                search: this.busca()
            };
            clearTimeout(timer);
            timer = setTimeout(() => this.carregarLancamentos(params), 300);
        });

        this.carregarCategorias();
    }

    recarregar(): void {
        this.carregarResumo(this.ano());
        this.carregarLancamentos({
            tipo: this.filtroTipo(),
            status: this.filtroStatus(),
            data_inicio: toApiDate(this.filtroPeriodo()?.[0]),
            data_fim: toApiDate(this.filtroPeriodo()?.[1] ?? this.filtroPeriodo()?.[0]),
            search: this.busca()
        });
        this.carregarCategorias();
    }

    carregarCategorias(): void {
        this.service.categorias().subscribe({ next: (c) => this.categorias.set(c), error: (e) => this.notify.erro(e) });
    }

    novo(tipo: TipoLancamento): void {
        this.editando.set(null);
        this.tipoNovo.set(tipo);
        this.dialogoLancamento.set(true);
    }

    editar(l: Lancamento): void {
        this.editando.set(l);
        this.dialogoLancamento.set(true);
    }

    verVencidos(): void {
        this.aba = 'lancamentos';
        this.filtroTipo.set('');
        this.filtroPeriodo.set(null);
        this.filtroStatus.set('vencido');
    }

    abrirBaixa(l: Lancamento): void {
        this.selecionado.set(l);
        this.baixaData = new Date();
        this.baixaForma = l.forma_pagamento;
        this.dialogoBaixa.set(true);
    }

    confirmarBaixa(): void {
        const l = this.selecionado();
        if (!l) return;
        this.processando.set(true);
        this.service.pagar(l.id, { data_pagamento: toApiDate(this.baixaData), forma_pagamento: this.baixaForma }).subscribe({
            next: (r) => {
                this.notify.sucesso(r.message);
                this.processando.set(false);
                this.dialogoBaixa.set(false);
                this.recarregar();
            },
            error: (e) => {
                this.notify.erro(e);
                this.processando.set(false);
            }
        });
    }

    cancelar(l: Lancamento): void {
        this.notify.confirmar(
            `Cancelar o lançamento <b>${l.descricao}</b>? Ele deixa de contar nos totais, mas continua no histórico.`,
            () =>
                this.service.cancelar(l.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.recarregar();
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Cancelar lançamento' }
        );
    }

    excluir(l: Lancamento): void {
        this.notify.confirmar(
            `Excluir o lançamento <b>${l.descricao}</b>? Prefira "cancelar" para manter o histórico.`,
            () =>
                this.service.excluirLancamento(l.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.recarregar();
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Excluir' }
        );
    }

    gerarRelatorio(): void {
        const [inicio, fim] = this.relPeriodo ?? [];
        this.processando.set(true);
        this.service.relatorio({ data_inicio: toApiDate(inicio), data_fim: toApiDate(fim), tipo: this.relTipo, status: this.relStatus }).subscribe({
            next: () => {
                this.processando.set(false);
                this.dialogoRelatorio.set(false);
            },
            error: (e) => {
                this.notify.erro(e);
                this.processando.set(false);
            }
        });
    }

    rotuloStatus(l: Lancamento): string {
        if (l.vencido) return 'Vencido';
        if (l.status === 'pago') return l.tipo === 'receita' ? 'Recebido' : 'Pago';
        return l.status === 'cancelado' ? 'Cancelado' : 'Pendente';
    }

    severidade(l: Lancamento): 'success' | 'warn' | 'danger' | 'secondary' {
        if (l.vencido) return 'danger';
        return l.status === 'pago' ? 'success' : l.status === 'cancelado' ? 'secondary' : 'warn';
    }

    // ---------------------------------------------------------------- gráficos

    private cores = computed(() => {
        this.layout.layoutConfig();
        const s = getComputedStyle(document.documentElement);
        const v = (n: string) => s.getPropertyValue(n).trim();
        return {
            texto: v('--text-color'),
            textoSecundario: v('--text-color-secondary'),
            borda: v('--surface-border'),
            verde: v('--p-green-500'),
            vermelho: v('--p-red-400'),
            paleta: ['--p-primary-700', '--graca-ouro', '--p-primary-400', '--graca-ouro-claro', '--p-primary-900', '--graca-ouro-escuro', '--p-primary-200', '--p-stone-500', '--p-amber-800'].map(v)
        };
    });

    graficoMensal = computed(() => ({
        labels: MESES,
        datasets: [
            { label: 'Receitas', data: this.resumo()?.receitas_por_mes ?? [], backgroundColor: this.cores().verde, borderRadius: 6, barPercentage: 0.6 },
            { label: 'Despesas', data: this.resumo()?.despesas_por_mes ?? [], backgroundColor: this.cores().vermelho, borderRadius: 6, barPercentage: 0.6 }
        ]
    }));

    graficoCategorias(tipo: TipoLancamento) {
        const dados = (tipo === 'receita' ? this.resumo()?.receitas_por_categoria : this.resumo()?.despesas_por_categoria) ?? {};
        return { labels: Object.keys(dados), datasets: [{ data: Object.values(dados), backgroundColor: this.cores().paleta }] };
    }

    private moeda = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    opcoesBarras = computed(() => {
        const c = this.cores();
        return {
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: c.texto } }, tooltip: { callbacks: { label: (ctx: { dataset: { label: string }; raw: number }) => `${ctx.dataset.label}: ${this.moeda(ctx.raw)}` } } },
            scales: {
                x: { ticks: { color: c.textoSecundario }, grid: { display: false } },
                y: { beginAtZero: true, ticks: { color: c.textoSecundario, callback: (v: number) => this.moeda(v) }, grid: { color: c.borda } }
            }
        };
    });

    opcoesPizza = computed(() => ({
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'right', labels: { color: this.cores().texto } },
            tooltip: { callbacks: { label: (ctx: { label: string; raw: number }) => `${ctx.label}: ${this.moeda(ctx.raw)}` } }
        }
    }));

    // ---------------------------------------------------------------- carga

    private carregarResumo(ano: number): void {
        this.service.resumo(ano).subscribe({ next: (r) => this.resumo.set(r), error: (e) => this.notify.erro(e) });
    }

    private carregarLancamentos(params: Record<string, string | null>): void {
        this.carregando.set(true);
        this.service.lancamentos(params).subscribe({
            next: (l) => {
                this.lancamentos.set(l);
                this.carregando.set(false);
            },
            error: (e) => {
                this.notify.erro(e);
                this.carregando.set(false);
            }
        });
    }
}
