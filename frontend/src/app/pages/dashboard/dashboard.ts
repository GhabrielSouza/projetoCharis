import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ChartModule } from 'primeng/chart';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { Dashboard as DashboardData } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { DashboardService } from '@/app/core/services/recursos.service';
import { fromApiDate } from '@/app/core/utils';
import { LayoutService } from '@/app/layout/service/layout.service';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

interface Card {
    titulo: string;
    valor: number;
    icone: string;
    fundo: string;
    corIcone: string;
    detalhe: string;
    link: string;
}

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [ChartModule, SelectModule, FormsModule, SkeletonModule, RouterModule, DatePipe],
    template: `
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h1 class="page-title">Dashboard</h1>
            <p-select [options]="anos" [ngModel]="ano()" (ngModelChange)="ano.set($event)" placeholder="Ano" styleClass="w-36" />
        </div>

        <div class="grid grid-cols-12 gap-6">
            @for (card of cards(); track card.titulo) {
                <a class="col-span-12 md:col-span-6 xl:col-span-3 no-underline" [routerLink]="card.link">
                    <div class="card mb-0 h-full">
                        <div class="flex justify-between mb-4">
                            <div>
                                <span class="block text-muted-color font-medium mb-4">{{ card.titulo }}</span>
                                <div class="text-surface-900 dark:text-surface-0 font-medium text-2xl">{{ card.valor }}</div>
                            </div>
                            <div class="flex items-center justify-center rounded-border {{ card.fundo }}" style="width: 2.75rem; height: 2.75rem">
                                <i class="pi {{ card.icone }} {{ card.corIcone }} text-xl!"></i>
                            </div>
                        </div>
                        <span class="text-muted-color">{{ card.detalhe }}</span>
                    </div>
                </a>
            } @empty {
                @for (i of [1, 2, 3, 4]; track i) {
                    <div class="col-span-12 md:col-span-6 xl:col-span-3"><p-skeleton height="8rem" /></div>
                }
            }

            <div class="col-span-12 xl:col-span-8">
                <div class="card mb-0 h-full">
                    <div class="font-semibold text-xl mb-4">Atendimentos e cestas por mês ({{ ano() }})</div>
                    <p-chart type="bar" [data]="graficoMensal()" [options]="opcoesBarras()" height="20rem" />
                </div>
            </div>

            <div class="col-span-12 xl:col-span-4">
                <div class="card mb-0 h-full">
                    <div class="font-semibold text-xl mb-4">Beneficiários por sexo</div>
                    <p-chart type="doughnut" [data]="graficoSexo()" [options]="opcoesPizza()" height="20rem" />
                </div>
            </div>

            <div class="col-span-12 xl:col-span-6">
                <div class="card mb-0 h-full">
                    <div class="font-semibold text-xl mb-4">Profissionais por área</div>
                    <p-chart type="bar" [data]="graficoAreas()" [options]="opcoesBarrasHorizontais()" height="18rem" />
                </div>
            </div>

            <div class="col-span-12 xl:col-span-6">
                <div class="card mb-0 h-full">
                    <div class="flex items-center justify-between mb-4">
                        <div class="font-semibold text-xl">Próximos agendamentos</div>
                        <a routerLink="/atendimentos" class="text-primary font-medium">Ver todos</a>
                    </div>
                    <ul class="list-none p-0 m-0">
                        @for (ag of dados()?.proximos_agendamentos ?? []; track ag.id) {
                            <li class="flex items-center justify-between py-3 border-b border-surface last:border-b-0">
                                <div>
                                    <div class="font-medium text-surface-900 dark:text-surface-0">{{ ag.beneficiario?.nome }}</div>
                                    <div class="text-muted-color text-sm">{{ ag.profissional?.nome_completo }}</div>
                                </div>
                                <span class="text-primary font-medium whitespace-nowrap">{{ data(ag.data_hora_agendamento) | date: "dd/MM 'às' HH:mm" }}</span>
                            </li>
                        } @empty {
                            <li class="text-muted-color py-3">Nenhum agendamento pendente.</li>
                        }
                    </ul>
                </div>
            </div>
        </div>
    `
})
export class Dashboard {
    private service = inject(DashboardService);
    private notify = inject(NotifyService);
    private layout = inject(LayoutService);

    private anoAtual = new Date().getFullYear();
    anos = Array.from({ length: 6 }, (_, i) => this.anoAtual - i);
    ano = signal(this.anoAtual);
    dados = signal<DashboardData | null>(null);

    /** Muda quando o tema muda, para recalcular as cores dos gráficos. */
    private tema = computed(() => {
        this.layout.layoutConfig();
        const s = getComputedStyle(document.documentElement);
        const v = (n: string) => s.getPropertyValue(n).trim();
        return {
            texto: v('--text-color'),
            textoSecundario: v('--text-color-secondary'),
            borda: v('--surface-border'),
            primaria: v('--p-primary-600'),
            primariaClara: v('--graca-ouro-claro'),
            paleta: [v('--p-primary-600'), v('--graca-ouro'), v('--p-primary-300'), v('--graca-ouro-claro'), v('--p-primary-800'), v('--graca-ouro-escuro')]
        };
    });

    cards = computed<Card[]>(() => {
        const t = this.dados()?.totais;
        if (!t) return [];
        return [
            { titulo: 'Beneficiários', valor: t.beneficiarios, icone: 'pi-users', fundo: 'bg-primary-100 dark:bg-primary-400/10', corIcone: 'text-primary-700 dark:text-primary-300', detalhe: `${t.beneficiarios_ativos} ativos`, link: '/beneficiarios' },
            { titulo: 'Profissionais', valor: t.profissionais, icone: 'pi-id-card', fundo: 'bg-yellow-100 dark:bg-yellow-400/10', corIcone: 'text-yellow-600', detalhe: 'cadastrados', link: '/profissionais' },
            { titulo: 'Atendimentos', valor: t.atendimentos, icone: 'pi-heart', fundo: 'bg-primary-100 dark:bg-primary-400/10', corIcone: 'text-primary-700 dark:text-primary-300', detalhe: `${t.agendamentos_pendentes} agendamentos pendentes`, link: '/atendimentos' },
            { titulo: 'Cestas entregues', valor: t.cestas, icone: 'pi-shopping-bag', fundo: 'bg-yellow-100 dark:bg-yellow-400/10', corIcone: 'text-yellow-600', detalhe: 'unidades no total', link: '/cestas' }
        ];
    });

    graficoMensal = computed(() => {
        const t = this.tema();
        return {
            labels: MESES,
            datasets: [
                { label: 'Atendimentos', data: this.dados()?.atendimentos_por_mes ?? [], backgroundColor: t.primaria, borderRadius: 6, barPercentage: 0.6 },
                { label: 'Cestas', data: this.dados()?.cestas_por_mes ?? [], backgroundColor: t.primariaClara, borderRadius: 6, barPercentage: 0.6 }
            ]
        };
    });

    graficoSexo = computed(() => {
        const porSexo = this.dados()?.beneficiarios_por_sexo ?? {};
        return {
            labels: Object.keys(porSexo).map((s) => s || 'Não informado'),
            datasets: [{ data: Object.values(porSexo), backgroundColor: this.tema().paleta }]
        };
    });

    graficoAreas = computed(() => {
        const porArea = this.dados()?.profissionais_por_area ?? {};
        return {
            labels: Object.keys(porArea),
            datasets: [{ label: 'Profissionais', data: Object.values(porArea), backgroundColor: this.tema().primaria, borderRadius: 6 }]
        };
    });

    opcoesBarras = computed(() => {
        const t = this.tema();
        return {
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: t.texto } } },
            scales: {
                x: { ticks: { color: t.textoSecundario }, grid: { display: false } },
                y: { beginAtZero: true, ticks: { color: t.textoSecundario, precision: 0 }, grid: { color: t.borda } }
            }
        };
    });

    /** Barras horizontais: o eixo das categorias é o Y e o dos valores, o X (tipos explícitos). */
    opcoesBarrasHorizontais = computed(() => {
        const t = this.tema();
        return {
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: { legend: { display: false } },
            scales: {
                x: { type: 'linear', beginAtZero: true, ticks: { color: t.textoSecundario, precision: 0 }, grid: { color: t.borda } },
                y: { type: 'category', ticks: { color: t.textoSecundario }, grid: { display: false } }
            }
        };
    });

    opcoesPizza = computed(() => ({
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { color: this.tema().texto } } }
    }));

    constructor() {
        effect(() => {
            this.service.carregar(this.ano()).subscribe({
                next: (d) => this.dados.set(d),
                error: (e) => this.notify.erro(e)
            });
        });
    }

    data = fromApiDate;
}
