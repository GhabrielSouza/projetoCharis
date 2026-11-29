import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Profissional } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { ProfissionalService } from '@/app/core/services/recursos.service';
import { fromApiDate, idade } from '@/app/core/utils';
import { ProfissionalForm } from './profissional-form';

@Component({
    selector: 'app-profissional-perfil',
    standalone: true,
    imports: [RouterModule, ButtonModule, TagModule, TableModule, SkeletonModule, DatePipe, ProfissionalForm],
    template: `
        <div class="mb-4">
            <p-button label="Profissionais" icon="pi pi-arrow-left" [text]="true" routerLink="/profissionais" />
        </div>

        @if (p(); as p) {
            <div class="card">
                <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
                    <div>
                        <h1 class="page-title mb-2">{{ p.nome_completo }}</h1>
                        <div class="flex flex-wrap items-center gap-3 text-muted-color">
                            <p-tag [value]="p.status" [severity]="p.status === 'ativo' ? 'success' : 'secondary'" />
                            <span>{{ p.perfil }} · {{ p.area_atuacao?.nome_area }}</span>
                            <span>Registro {{ p.numero_registro }}</span>
                        </div>
                    </div>
                    <p-button label="Editar" icon="pi pi-pencil" (onClick)="dialogo.set(true)" />
                </div>

                <div class="grid grid-cols-12 gap-6">
                    <div class="col-span-12 md:col-span-3"><span class="info-label">Nascimento</span>{{ data(p.data_nascimento) | date: 'dd/MM/yyyy' }} ({{ idade(p.data_nascimento) }} anos)</div>
                    <div class="col-span-12 md:col-span-3"><span class="info-label">CPF</span>{{ p.cpf }}</div>
                    <div class="col-span-12 md:col-span-3"><span class="info-label">Telefone</span>{{ p.telefone }}</div>
                    <div class="col-span-12 md:col-span-3"><span class="info-label">E-mail</span>{{ p.email || '—' }}</div>
                    <div class="col-span-12 md:col-span-3"><span class="info-label">Total de atendimentos</span><b class="text-xl">{{ p.atendimentos_realizados_count ?? 0 }}</b></div>
                    <div class="col-span-12 md:col-span-9">
                        <span class="info-label">Salas de aula</span>
                        @for (s of p.salas ?? []; track s.id; let last = $last) {
                            <a [routerLink]="['/salas', s.id]" class="text-primary">{{ s.nome }} ({{ s.alunos_count }} alunos)</a>{{ last ? '' : ', ' }}
                        } @empty { — }
                    </div>
                    @if (p.observacoes) {
                        <div class="col-span-12"><span class="info-label">Observações</span>{{ p.observacoes }}</div>
                    }
                </div>
            </div>

            <div class="grid grid-cols-12 gap-6">
                <div class="col-span-12 xl:col-span-5">
                    <div class="card h-full">
                        <div class="font-semibold text-xl mb-4">Agenda pendente</div>
                        <ul class="list-none p-0 m-0">
                            @for (a of p.agendamentos ?? []; track a.id) {
                                <li class="flex justify-between py-3 border-b border-surface last:border-b-0">
                                    <span>{{ a.beneficiario?.nome }}</span>
                                    <span class="text-primary font-medium">{{ data(a.data_hora_agendamento) | date: "dd/MM 'às' HH:mm" }}</span>
                                </li>
                            } @empty {
                                <li class="text-muted-color">Nenhum agendamento pendente.</li>
                            }
                        </ul>
                    </div>
                </div>
                <div class="col-span-12 xl:col-span-7">
                    <div class="card h-full">
                        <div class="font-semibold text-xl mb-4">Últimos atendimentos</div>
                        <p-table [value]="p.atendimentos_realizados ?? []">
                            <ng-template #header>
                                <tr><th>Data</th><th>Beneficiário</th><th>Tipo</th></tr>
                            </ng-template>
                            <ng-template #body let-a>
                                <tr>
                                    <td class="whitespace-nowrap">{{ data(a.data_hora_atendimento) | date: 'dd/MM/yyyy HH:mm' }}</td>
                                    <td>{{ a.beneficiario?.nome }}</td>
                                    <td>{{ a.tipo_de_atendimento?.nome }}</td>
                                </tr>
                            </ng-template>
                            <ng-template #emptymessage><tr><td colspan="3" class="text-muted-color">Nenhum atendimento.</td></tr></ng-template>
                        </p-table>
                    </div>
                </div>
            </div>

            <app-profissional-form [(visible)]="dialogo" [profissional]="p" (salvo)="carregar()" />
        } @else {
            <div class="card"><p-skeleton height="12rem" /></div>
        }
    `
})
export class ProfissionalPerfil {
    private service = inject(ProfissionalService);
    private notify = inject(NotifyService);

    id = input.required<string>();
    p = signal<Profissional | null>(null);
    dialogo = signal(false);

    idade = idade;
    data = fromApiDate;

    constructor() {
        effect(() => this.carregar());
    }

    carregar(): void {
        this.service.buscar(Number(this.id())).subscribe({
            next: (p) => this.p.set(p),
            error: (e) => this.notify.erro(e)
        });
    }
}
