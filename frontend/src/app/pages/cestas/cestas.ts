import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TextareaModule } from 'primeng/textarea';
import { ToolbarModule } from 'primeng/toolbar';
import { TooltipModule } from 'primeng/tooltip';
import { Beneficiario, Cesta } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { BeneficiarioService, CestaService } from '@/app/core/services/recursos.service';
import { errosDaApi, fromApiDate, toApiDate } from '@/app/core/utils';

@Component({
    selector: 'app-cestas',
    standalone: true,
    imports: [TableModule, ToolbarModule, ButtonModule, DialogModule, SelectModule, DatePickerModule, InputNumberModule, TextareaModule, InputTextModule, IconFieldModule, InputIconModule, TooltipModule, ReactiveFormsModule, DatePipe],
    template: `
        <div class="card">
            <p-toolbar styleClass="mb-6">
                <ng-template #start><h1 class="page-title">Cestas básicas</h1></ng-template>
                <ng-template #end><p-button label="Registrar entrega" icon="pi pi-plus" (onClick)="abrir()" /></ng-template>
            </p-toolbar>

            <div class="flex flex-wrap gap-4 mb-4 text-sm">
                <span><b>{{ cestas().length }}</b> entregas</span>
                <span><b>{{ totalUnidades() }}</b> cestas no total</span>
                <span><b>{{ beneficiariosAtendidos() }}</b> famílias atendidas</span>
            </div>

            <p-table #dt [value]="cestas()" [loading]="carregando()" [paginator]="true" [rows]="10" [rowHover]="true" [globalFilterFields]="['beneficiario.nome', 'beneficiario.cpf', 'observacoes']" [tableStyle]="{ 'min-width': '50rem' }">
                <ng-template #caption>
                    <div class="flex justify-end">
                        <p-iconfield>
                            <p-inputicon styleClass="pi pi-search" />
                            <input pInputText type="text" (input)="dt.filterGlobal($any($event.target).value, 'contains')" placeholder="Buscar beneficiário..." />
                        </p-iconfield>
                    </div>
                </ng-template>
                <ng-template #header>
                    <tr>
                        <th pSortableColumn="data_entrega">Data <p-sortIcon field="data_entrega" /></th>
                        <th pSortableColumn="beneficiario.nome">Beneficiário <p-sortIcon field="beneficiario.nome" /></th>
                        <th>CPF</th>
                        <th pSortableColumn="quantidade">Qtd. <p-sortIcon field="quantidade" /></th>
                        <th>Observações</th>
                        <th style="width: 8rem"></th>
                    </tr>
                </ng-template>
                <ng-template #body let-c>
                    <tr>
                        <td>{{ data(c.data_entrega) | date: 'dd/MM/yyyy' }}</td>
                        <td>{{ c.beneficiario?.nome }}</td>
                        <td>{{ c.beneficiario?.cpf }}</td>
                        <td>{{ c.quantidade }}</td>
                        <td>{{ c.observacoes || '—' }}</td>
                        <td class="text-right whitespace-nowrap">
                            <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" pTooltip="Editar" (onClick)="abrir(c)" />
                            <p-button icon="pi pi-trash" [rounded]="true" [text]="true" severity="danger" pTooltip="Excluir" (onClick)="excluir(c)" />
                        </td>
                    </tr>
                </ng-template>
                <ng-template #emptymessage><tr><td colspan="6" class="text-center text-muted-color py-6">Nenhuma entrega registrada.</td></tr></ng-template>
            </p-table>
        </div>

        <p-dialog [header]="editando() ? 'Editar entrega' : 'Registrar entrega'" [(visible)]="dialogo" [modal]="true" [style]="{ width: '34rem' }" [breakpoints]="{ '640px': '95vw' }">
            <form [formGroup]="form" (ngSubmit)="salvar()" id="form-cesta" class="flex flex-col gap-4">
                <div>
                    <label for="benef" class="info-label">Beneficiário *</label>
                    <p-select inputId="benef" formControlName="beneficiario_id" [options]="beneficiarios()" optionLabel="nome" optionValue="id" [filter]="true" filterBy="nome,cpf" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                    @if (erros()['beneficiario_id']) { <small class="field-error">{{ erros()['beneficiario_id'] }}</small> }
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label for="data" class="info-label">Data da entrega *</label>
                        <p-datepicker inputId="data" formControlName="data_entrega" dateFormat="dd/mm/yy" [showIcon]="true" styleClass="w-full" appendTo="body" />
                    </div>
                    <div>
                        <label for="qtd" class="info-label">Quantidade *</label>
                        <p-inputnumber inputId="qtd" formControlName="quantidade" [min]="1" [showButtons]="true" styleClass="w-full" />
                    </div>
                </div>
                <div>
                    <label for="obs" class="info-label">Observações</label>
                    <textarea pTextarea id="obs" formControlName="observacoes" rows="3" class="w-full"></textarea>
                </div>
            </form>
            <ng-template #footer>
                <p-button label="Cancelar" icon="pi pi-times" text (click)="dialogo.set(false)" />
                <p-button label="Salvar" icon="pi pi-check" (onClick)="salvar()" [loading]="salvando()" />
            </ng-template>
        </p-dialog>
    `
})
export class Cestas implements OnInit {
    private service = inject(CestaService);
    private beneficiarioService = inject(BeneficiarioService);
    private notify = inject(NotifyService);
    private fb = inject(FormBuilder);

    cestas = signal<Cesta[]>([]);
    beneficiarios = signal<Beneficiario[]>([]);
    carregando = signal(true);
    dialogo = signal(false);
    editando = signal<Cesta | null>(null);
    salvando = signal(false);
    erros = signal<Record<string, string>>({});

    totalUnidades = computed(() => this.cestas().reduce((s, c) => s + c.quantidade, 0));
    beneficiariosAtendidos = computed(() => new Set(this.cestas().map((c) => c.beneficiario_id)).size);

    form = this.fb.group({
        beneficiario_id: [null as number | null, Validators.required],
        data_entrega: [new Date() as Date | null, Validators.required],
        quantidade: [1 as number | null, [Validators.required, Validators.min(1)]],
        observacoes: ['']
    });

    data = fromApiDate;

    ngOnInit(): void {
        this.carregar();
    }

    carregar(): void {
        this.carregando.set(true);
        this.service.listar().subscribe({
            next: (l) => {
                this.cestas.set(l);
                this.carregando.set(false);
            },
            error: (e) => {
                this.notify.erro(e);
                this.carregando.set(false);
            }
        });
    }

    abrir(c?: Cesta): void {
        this.editando.set(c ?? null);
        this.erros.set({});
        this.beneficiarioService.listar(c ? {} : { status: 'ativo' }).subscribe((l) => this.beneficiarios.set(l));
        this.form.reset({
            beneficiario_id: c?.beneficiario_id ?? null,
            data_entrega: fromApiDate(c?.data_entrega) ?? new Date(),
            quantidade: c?.quantidade ?? 1,
            observacoes: c?.observacoes ?? ''
        });
        this.dialogo.set(true);
    }

    salvar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.notify.erro('Preencha os campos obrigatórios (*).');
            return;
        }
        const { data_entrega, ...resto } = this.form.getRawValue();
        const dados = { ...resto, data_entrega: toApiDate(data_entrega) } as unknown as Partial<Cesta>;

        this.salvando.set(true);
        this.service.salvar(dados, this.editando()?.id).subscribe({
            next: () => {
                this.notify.sucesso(this.editando() ? 'Entrega atualizada.' : 'Entrega registrada.');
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

    excluir(c: Cesta): void {
        this.notify.confirmar(
            `Excluir a entrega para <b>${c.beneficiario?.nome}</b>?`,
            () =>
                this.service.excluir(c.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.cestas.update((l) => l.filter((x) => x.id !== c.id));
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Excluir' }
        );
    }
}
