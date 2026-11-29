import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { Beneficiario } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { BeneficiarioService, RelatorioService } from '@/app/core/services/recursos.service';
import { toApiDate } from '@/app/core/utils';

type Chave = 'periodo' | 'beneficiario' | 'cestas' | 'anual';

@Component({
    selector: 'app-relatorios',
    standalone: true,
    imports: [ButtonModule, DatePickerModule, SelectModule, FormsModule],
    template: `
        <h1 class="page-title mb-6">Relatórios</h1>

        <div class="grid grid-cols-12 gap-6">
            <!-- Atendimentos por período -->
            <div class="col-span-12 lg:col-span-6">
                <div class="card h-full mb-0 flex flex-col gap-4">
                    <div class="flex items-center gap-3">
                        <i class="pi pi-calendar text-2xl! text-primary"></i>
                        <div>
                            <div class="font-semibold text-xl">Atendimentos por período</div>
                            <span class="text-muted-color">Todos os atendimentos realizados no intervalo.</span>
                        </div>
                    </div>
                    <p-datepicker [(ngModel)]="periodo" selectionMode="range" dateFormat="dd/mm/yy" placeholder="Selecione o período" [showIcon]="true" [readonlyInput]="true" styleClass="w-full" />
                    <p-button label="Gerar PDF" icon="pi pi-file-pdf" [disabled]="!periodo?.[1]" [loading]="gerando() === 'periodo'" (onClick)="gerarPeriodo()" />
                </div>
            </div>

            <!-- Atendimentos por beneficiário -->
            <div class="col-span-12 lg:col-span-6">
                <div class="card h-full mb-0 flex flex-col gap-4">
                    <div class="flex items-center gap-3">
                        <i class="pi pi-user text-2xl! text-primary"></i>
                        <div>
                            <div class="font-semibold text-xl">Atendimentos por beneficiário</div>
                            <span class="text-muted-color">Histórico completo de uma pessoa.</span>
                        </div>
                    </div>
                    <p-select [options]="beneficiarios()" [(ngModel)]="beneficiarioId" optionLabel="nome" optionValue="id" [filter]="true" filterBy="nome,cpf" placeholder="Selecione o beneficiário" styleClass="w-full" />
                    <p-button label="Gerar PDF" icon="pi pi-file-pdf" [disabled]="!beneficiarioId" [loading]="gerando() === 'beneficiario'" (onClick)="gerar('beneficiario', relatorios.atendimentosPorBeneficiario(beneficiarioId!))" />
                </div>
            </div>

            <!-- Cestas -->
            <div class="col-span-12 lg:col-span-6">
                <div class="card h-full mb-0 flex flex-col gap-4">
                    <div class="flex items-center gap-3">
                        <i class="pi pi-shopping-bag text-2xl! text-primary"></i>
                        <div>
                            <div class="font-semibold text-xl">Cestas básicas entregues</div>
                            <span class="text-muted-color">Filtre por beneficiário e/ou período (ambos opcionais).</span>
                        </div>
                    </div>
                    <p-select [options]="beneficiarios()" [(ngModel)]="cestaBeneficiarioId" optionLabel="nome" optionValue="id" [filter]="true" filterBy="nome,cpf" [showClear]="true" placeholder="Todos os beneficiários" styleClass="w-full" />
                    <p-datepicker [(ngModel)]="periodoCestas" selectionMode="range" dateFormat="dd/mm/yy" placeholder="Todo o período" [showIcon]="true" [showButtonBar]="true" [readonlyInput]="true" styleClass="w-full" />
                    <p-button label="Gerar PDF" icon="pi pi-file-pdf" [disabled]="!!periodoCestas?.[0] && !periodoCestas?.[1]" [loading]="gerando() === 'cestas'" (onClick)="gerarCestas()" />
                </div>
            </div>

            <!-- Anual -->
            <div class="col-span-12 lg:col-span-6">
                <div class="card h-full mb-0 flex flex-col gap-4">
                    <div class="flex items-center gap-3">
                        <i class="pi pi-chart-bar text-2xl! text-primary"></i>
                        <div>
                            <div class="font-semibold text-xl">Relatório anual</div>
                            <span class="text-muted-color">Atendimentos por área/profissional e cestas, mês a mês.</span>
                        </div>
                    </div>
                    <p-select [options]="anos" [(ngModel)]="ano" placeholder="Ano" styleClass="w-full" />
                    <p-button label="Gerar PDF" icon="pi pi-file-pdf" [loading]="gerando() === 'anual'" (onClick)="gerar('anual', relatorios.anual(ano))" />
                </div>
            </div>
        </div>
    `
})
export class Relatorios implements OnInit {
    relatorios = inject(RelatorioService);
    private beneficiarioService = inject(BeneficiarioService);
    private notify = inject(NotifyService);

    beneficiarios = signal<Beneficiario[]>([]);
    gerando = signal<Chave | null>(null);

    periodo: Date[] | null = null;
    beneficiarioId: number | null = null;
    cestaBeneficiarioId: number | null = null;
    periodoCestas: Date[] | null = null;
    anos = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
    ano = this.anos[0];

    ngOnInit(): void {
        this.beneficiarioService.listar().subscribe((l) => this.beneficiarios.set(l));
    }

    gerarPeriodo(): void {
        const [inicio, fim] = this.periodo ?? [];
        this.gerar('periodo', this.relatorios.atendimentosPorPeriodo(toApiDate(inicio)!, toApiDate(fim)!));
    }

    gerarCestas(): void {
        const [inicio, fim] = this.periodoCestas ?? [];
        this.gerar('cestas', this.relatorios.cestas({ beneficiario_id: this.cestaBeneficiarioId, data_inicio: toApiDate(inicio), data_fim: toApiDate(fim) }));
    }

    gerar(chave: Chave, req: Observable<void>): void {
        this.gerando.set(chave);
        req.subscribe({
            next: () => this.gerando.set(null),
            error: (e) => {
                this.notify.erro(e);
                this.gerando.set(null);
            }
        });
    }
}
