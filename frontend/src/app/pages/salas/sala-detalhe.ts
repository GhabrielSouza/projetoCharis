import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { Beneficiario, Sala } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { BeneficiarioService, SalaService } from '@/app/core/services/recursos.service';
import { idade } from '@/app/core/utils';

@Component({
    selector: 'app-sala-detalhe',
    standalone: true,
    imports: [RouterModule, ButtonModule, TableModule, TagModule, TooltipModule, MultiSelectModule, SkeletonModule, FormsModule],
    template: `
        <div class="mb-4">
            <p-button label="Salas de aula" icon="pi pi-arrow-left" [text]="true" routerLink="/salas" />
        </div>

        @if (sala(); as sala) {
            <div class="card">
                <h1 class="page-title mb-2">{{ sala.nome }}</h1>
                <div class="text-muted-color mb-2"><i class="pi pi-user mr-1"></i>{{ sala.profissional?.nome_completo }}</div>
                @if (sala.descricao) {
                    <p class="m-0">{{ sala.descricao }}</p>
                }
            </div>

            <div class="card">
                <div class="flex flex-wrap items-end gap-4 mb-6">
                    <div class="grow">
                        <label for="add" class="info-label">Adicionar alunos</label>
                        <p-multiselect
                            inputId="add"
                            [options]="disponiveis()"
                            [(ngModel)]="selecionados"
                            optionLabel="nome"
                            optionValue="id"
                            [filter]="true"
                            filterBy="nome,cpf"
                            placeholder="Selecione beneficiários"
                            display="chip"
                            styleClass="w-full"
                        />
                    </div>
                    <p-button label="Adicionar" icon="pi pi-user-plus" [disabled]="!selecionados.length" [loading]="adicionando()" (onClick)="adicionar()" />
                </div>

                <div class="font-semibold text-lg mb-3">Alunos ({{ sala.alunos?.length ?? 0 }})</div>
                <p-table [value]="sala.alunos ?? []" [rowHover]="true" [paginator]="(sala.alunos?.length ?? 0) > 15" [rows]="15">
                    <ng-template #header>
                        <tr><th>Nome</th><th>CPF</th><th>Idade</th><th>Telefone</th><th>Status</th><th></th></tr>
                    </ng-template>
                    <ng-template #body let-a>
                        <tr>
                            <td><a [routerLink]="['/beneficiarios', a.id]" class="text-primary hover:underline">{{ a.nome }}</a></td>
                            <td>{{ a.cpf }}</td>
                            <td>{{ idade(a.data_nascimento) }}</td>
                            <td>{{ a.telefone || '—' }}</td>
                            <td><p-tag [value]="a.status" [severity]="a.status === 'ativo' ? 'success' : 'secondary'" /></td>
                            <td class="text-right"><p-button icon="pi pi-user-minus" [rounded]="true" [text]="true" severity="danger" pTooltip="Remover da sala" (onClick)="remover(a)" /></td>
                        </tr>
                    </ng-template>
                    <ng-template #emptymessage><tr><td colspan="6" class="text-center text-muted-color py-6">Nenhum aluno nesta sala.</td></tr></ng-template>
                </p-table>
            </div>
        } @else {
            <div class="card"><p-skeleton height="10rem" /></div>
        }
    `
})
export class SalaDetalhe {
    private service = inject(SalaService);
    private beneficiarioService = inject(BeneficiarioService);
    private notify = inject(NotifyService);

    id = input.required<string>();
    sala = signal<Sala | null>(null);
    todos = signal<Beneficiario[]>([]);
    selecionados: number[] = [];
    adicionando = signal(false);

    /** Beneficiários ativos que ainda não estão na sala. */
    disponiveis = computed(() => {
        const naSala = new Set((this.sala()?.alunos ?? []).map((a) => a.id));
        return this.todos().filter((b) => !naSala.has(b.id));
    });

    idade = idade;

    constructor() {
        effect(() => this.carregar());
        this.beneficiarioService.listar({ status: 'ativo' }).subscribe((l) => this.todos.set(l));
    }

    carregar(): void {
        this.service.buscar(Number(this.id())).subscribe({
            next: (s) => this.sala.set(s),
            error: (e) => this.notify.erro(e)
        });
    }

    adicionar(): void {
        this.adicionando.set(true);
        this.service.adicionarAlunos(Number(this.id()), this.selecionados).subscribe({
            next: (r) => {
                this.notify.sucesso(r.message);
                this.selecionados = [];
                this.adicionando.set(false);
                this.carregar();
            },
            error: (e) => {
                this.notify.erro(e);
                this.adicionando.set(false);
            }
        });
    }

    remover(aluno: Beneficiario): void {
        this.notify.confirmar(`Remover <b>${aluno.nome}</b> desta sala?`, () =>
            this.service.removerAluno(Number(this.id()), aluno.id).subscribe({
                next: (r) => {
                    this.notify.sucesso(r.message);
                    this.carregar();
                },
                error: (e) => this.notify.erro(e)
            })
        );
    }
}
