import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TextareaModule } from 'primeng/textarea';
import { ToolbarModule } from 'primeng/toolbar';
import { Profissional, Sala } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { ProfissionalService, SalaService } from '@/app/core/services/recursos.service';
import { errosDaApi } from '@/app/core/utils';

@Component({
    selector: 'app-salas',
    standalone: true,
    imports: [ToolbarModule, ButtonModule, DialogModule, InputTextModule, SelectModule, TextareaModule, SkeletonModule, ReactiveFormsModule, RouterModule],
    template: `
        <p-toolbar styleClass="mb-6">
            <ng-template #start><h1 class="page-title">Salas de aula</h1></ng-template>
            <ng-template #end><p-button label="Nova sala" icon="pi pi-plus" (onClick)="abrir()" /></ng-template>
        </p-toolbar>

        <div class="grid grid-cols-12 gap-6">
            @if (carregando()) {
                @for (i of [1, 2, 3]; track i) {
                    <div class="col-span-12 md:col-span-6 xl:col-span-4"><p-skeleton height="10rem" /></div>
                }
            } @else {
                @for (s of salas(); track s.id) {
                    <div class="col-span-12 md:col-span-6 xl:col-span-4">
                        <div class="card mb-0 h-full flex flex-col">
                            <div class="flex items-start justify-between gap-2 mb-2">
                                <a [routerLink]="['/salas', s.id]" class="text-xl font-semibold text-primary hover:underline">{{ s.nome }}</a>
                                <span class="flex items-center gap-1 text-muted-color whitespace-nowrap"><i class="pi pi-users"></i>{{ s.alunos_count ?? 0 }}</span>
                            </div>
                            <div class="text-muted-color mb-2"><i class="pi pi-user mr-1"></i>{{ s.profissional?.nome_completo }}</div>
                            <p class="grow m-0 mb-4">{{ s.descricao || 'Sem descrição.' }}</p>
                            <div class="flex justify-end gap-1">
                                <p-button label="Alunos" icon="pi pi-users" [text]="true" [routerLink]="['/salas', s.id]" />
                                <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" (onClick)="abrir(s)" ariaLabel="Editar" />
                                <p-button icon="pi pi-trash" [rounded]="true" [text]="true" severity="danger" (onClick)="excluir(s)" ariaLabel="Excluir" />
                            </div>
                        </div>
                    </div>
                } @empty {
                    <div class="col-span-12 card text-center text-muted-color">Nenhuma sala cadastrada.</div>
                }
            }
        </div>

        <p-dialog [header]="editando() ? 'Editar sala' : 'Nova sala'" [(visible)]="dialogo" [modal]="true" [style]="{ width: '34rem' }" [breakpoints]="{ '640px': '95vw' }">
            <form [formGroup]="form" (ngSubmit)="salvar()" id="form-sala" class="flex flex-col gap-4">
                <div>
                    <label for="nome" class="info-label">Nome *</label>
                    <input pInputText id="nome" formControlName="nome" class="w-full" />
                    @if (erros()['nome']) { <small class="field-error">{{ erros()['nome'] }}</small> }
                </div>
                <div>
                    <label for="prof" class="info-label">Professor(a) responsável *</label>
                    <p-select inputId="prof" formControlName="profissional_id" [options]="profissionais()" optionLabel="nome_completo" optionValue="id" [filter]="true" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                    @if (erros()['profissional_id']) { <small class="field-error">{{ erros()['profissional_id'] }}</small> }
                </div>
                <div>
                    <label for="desc" class="info-label">Descrição</label>
                    <textarea pTextarea id="desc" formControlName="descricao" rows="3" class="w-full"></textarea>
                </div>
            </form>
            <ng-template #footer>
                <p-button label="Cancelar" icon="pi pi-times" text (click)="dialogo.set(false)" />
                <p-button label="Salvar" icon="pi pi-check" (onClick)="salvar()" [loading]="salvando()" />
            </ng-template>
        </p-dialog>
    `
})
export class Salas implements OnInit {
    private service = inject(SalaService);
    private profissionalService = inject(ProfissionalService);
    private notify = inject(NotifyService);
    private fb = inject(FormBuilder);

    salas = signal<Sala[]>([]);
    profissionais = signal<Profissional[]>([]);
    carregando = signal(true);
    dialogo = signal(false);
    editando = signal<Sala | null>(null);
    salvando = signal(false);
    erros = signal<Record<string, string>>({});

    form = this.fb.group({
        nome: ['', Validators.required],
        profissional_id: [null as number | null, Validators.required],
        descricao: ['']
    });

    ngOnInit(): void {
        this.carregar();
    }

    carregar(): void {
        this.service.listar().subscribe({
            next: (l) => {
                this.salas.set(l);
                this.carregando.set(false);
            },
            error: (e) => {
                this.notify.erro(e);
                this.carregando.set(false);
            }
        });
    }

    abrir(s?: Sala): void {
        this.editando.set(s ?? null);
        this.erros.set({});
        this.profissionalService.listar().subscribe((l) => this.profissionais.set(l));
        this.form.reset({ nome: s?.nome ?? '', profissional_id: s?.profissional_id ?? null, descricao: s?.descricao ?? '' });
        this.dialogo.set(true);
    }

    salvar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }
        this.salvando.set(true);
        this.service.salvar(this.form.getRawValue() as Partial<Sala>, this.editando()?.id).subscribe({
            next: () => {
                this.notify.sucesso(this.editando() ? 'Sala atualizada.' : 'Sala criada.');
                this.salvando.set(false);
                this.dialogo.set(false);
                this.carregar();
            },
            error: (err) => {
                this.erros.set(errosDaApi(err).campos);
                this.notify.erro(err);
                this.salvando.set(false);
            }
        });
    }

    excluir(s: Sala): void {
        this.notify.confirmar(
            `Excluir a sala <b>${s.nome}</b>? Os alunos serão desvinculados.`,
            () =>
                this.service.excluir(s.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.salas.update((l) => l.filter((x) => x.id !== s.id));
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Excluir' }
        );
    }
}
