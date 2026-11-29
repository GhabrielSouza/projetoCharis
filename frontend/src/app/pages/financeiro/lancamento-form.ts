import { Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TextareaModule } from 'primeng/textarea';
import { startWith } from 'rxjs';
import { CategoriaFinanceira, Lancamento, StatusLancamento, TipoLancamento } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { FinanceiroService } from '@/app/core/services/recursos.service';
import { errosDaApi, fromApiDate, toApiDate } from '@/app/core/utils';

@Component({
    selector: 'app-lancamento-form',
    standalone: true,
    imports: [ReactiveFormsModule, DialogModule, ButtonModule, InputTextModule, InputNumberModule, SelectModule, SelectButtonModule, DatePickerModule, TextareaModule],
    template: `
        <p-dialog [header]="titulo()" [(visible)]="visible" [modal]="true" [style]="{ width: '46rem' }" [breakpoints]="{ '960px': '95vw' }" (onHide)="erros.set({})">
            <form [formGroup]="form" (ngSubmit)="salvar()" id="form-lancamento" class="grid grid-cols-12 gap-4">
                <div class="col-span-12">
                    <p-selectbutton formControlName="tipo" [options]="tipos" optionLabel="label" optionValue="value" [allowEmpty]="false" />
                </div>
                <div class="col-span-12 md:col-span-8">
                    <label for="desc" class="info-label">Descrição *</label>
                    <input pInputText id="desc" formControlName="descricao" class="w-full" placeholder="Ex.: Doação mensal, conta de luz..." />
                    @if (erros()['descricao']) { <small class="field-error">{{ erros()['descricao'] }}</small> }
                </div>
                <div class="col-span-12 md:col-span-4">
                    <label for="valor" class="info-label">Valor *</label>
                    <p-inputnumber inputId="valor" formControlName="valor" mode="currency" currency="BRL" locale="pt-BR" [min]="0" styleClass="w-full" />
                    @if (erros()['valor']) { <small class="field-error">{{ erros()['valor'] }}</small> }
                </div>
                <div class="col-span-12 md:col-span-6">
                    <label for="cat" class="info-label">Categoria *</label>
                    <p-select inputId="cat" formControlName="categoria_financeira_id" [options]="categoriasDoTipo()" optionLabel="nome" optionValue="id" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                    @if (erros()['categoria_financeira_id']) { <small class="field-error">{{ erros()['categoria_financeira_id'] }}</small> }
                </div>
                <div class="col-span-12 md:col-span-6">
                    <label for="fav" class="info-label">{{ tipo() === 'receita' ? 'Doador / origem' : 'Fornecedor / favorecido' }}</label>
                    <input pInputText id="fav" formControlName="favorecido" class="w-full" />
                </div>
                <div class="col-span-12 md:col-span-4">
                    <label for="comp" class="info-label">Data (competência) *</label>
                    <p-datepicker inputId="comp" formControlName="data_lancamento" dateFormat="dd/mm/yy" [showIcon]="true" styleClass="w-full" appendTo="body" />
                </div>
                <div class="col-span-12 md:col-span-4">
                    <label for="venc" class="info-label">Vencimento</label>
                    <p-datepicker inputId="venc" formControlName="data_vencimento" dateFormat="dd/mm/yy" [showIcon]="true" [showButtonBar]="true" styleClass="w-full" appendTo="body" />
                </div>
                <div class="col-span-12 md:col-span-4">
                    <label for="doc" class="info-label">Nº documento / recibo</label>
                    <input pInputText id="doc" formControlName="documento" class="w-full" />
                </div>
                <div class="col-span-12 md:col-span-4">
                    <label for="status" class="info-label">Situação *</label>
                    <p-select inputId="status" formControlName="status" [options]="statusOpcoes()" optionLabel="label" optionValue="value" styleClass="w-full" appendTo="body" />
                </div>
                @if (pago()) {
                    <div class="col-span-12 md:col-span-4">
                        <label for="pag" class="info-label">Data do {{ tipo() === 'receita' ? 'recebimento' : 'pagamento' }} *</label>
                        <p-datepicker inputId="pag" formControlName="data_pagamento" dateFormat="dd/mm/yy" [maxDate]="hoje" [showIcon]="true" styleClass="w-full" appendTo="body" />
                        @if (erros()['data_pagamento']) { <small class="field-error">{{ erros()['data_pagamento'] }}</small> }
                    </div>
                }
                <div class="col-span-12 md:col-span-4">
                    <label for="forma" class="info-label">Forma de pagamento</label>
                    <p-select inputId="forma" formControlName="forma_pagamento" [options]="formasPagamento()" [showClear]="true" placeholder="—" styleClass="w-full" appendTo="body" />
                </div>
                <div class="col-span-12">
                    <label for="obs" class="info-label">Observações</label>
                    <textarea pTextarea id="obs" formControlName="observacoes" rows="2" class="w-full"></textarea>
                </div>
            </form>
            <ng-template #footer>
                <p-button label="Cancelar" icon="pi pi-times" text (click)="visible.set(false)" />
                <p-button label="Salvar" icon="pi pi-check" (onClick)="salvar()" [loading]="salvando()" />
            </ng-template>
        </p-dialog>
    `
})
export class LancamentoForm {
    private fb = inject(FormBuilder);
    private service = inject(FinanceiroService);
    private notify = inject(NotifyService);

    visible = model(false);
    lancamento = input<Lancamento | null>(null);
    /** Tipo inicial ao criar ("Nova receita" / "Nova despesa"). */
    tipoInicial = input<TipoLancamento>('despesa');
    categorias = input<CategoriaFinanceira[]>([]);
    formasPagamento = input<string[]>([]);
    salvo = output<void>();

    hoje = new Date();
    erros = signal<Record<string, string>>({});
    salvando = signal(false);

    tipos = [
        { label: 'Receita (entrada)', value: 'receita' },
        { label: 'Despesa (saída)', value: 'despesa' }
    ];

    form = this.fb.group({
        tipo: ['despesa' as TipoLancamento, Validators.required],
        descricao: ['', Validators.required],
        valor: [null as number | null, [Validators.required, Validators.min(0.01)]],
        categoria_financeira_id: [null as number | null, Validators.required],
        favorecido: [''],
        data_lancamento: [new Date() as Date | null, Validators.required],
        data_vencimento: [null as Date | null],
        documento: [''],
        status: ['pendente' as StatusLancamento, Validators.required],
        data_pagamento: [null as Date | null],
        forma_pagamento: [null as string | null],
        observacoes: ['']
    });

    tipo = toSignal(this.form.controls.tipo.valueChanges.pipe(startWith(this.form.controls.tipo.value)), { requireSync: true });
    private status = toSignal(this.form.controls.status.valueChanges.pipe(startWith(this.form.controls.status.value)), { requireSync: true });
    pago = computed(() => this.status() === 'pago');

    categoriasDoTipo = computed(() => this.categorias().filter((c) => c.tipo === this.tipo() && (c.ativo || c.id === this.lancamento()?.categoria_financeira_id)));

    statusOpcoes = computed(() => [
        { label: 'Pendente', value: 'pendente' },
        { label: this.tipo() === 'receita' ? 'Recebido' : 'Pago', value: 'pago' },
        ...(this.lancamento() ? [{ label: 'Cancelado', value: 'cancelado' }] : [])
    ]);

    titulo = computed(() => (this.lancamento() ? 'Editar lançamento' : this.tipo() === 'receita' ? 'Nova receita' : 'Nova despesa'));

    constructor() {
        effect(() => {
            if (!this.visible()) return;
            const l = this.lancamento();
            // untracked: form.reset() lê sinais internos do formulário (touched/pristine);
            // sem isso, qualquer interação com um campo reexecutaria o effect e limparia o form.
            untracked(() => {
                this.form.reset({
                    tipo: l?.tipo ?? this.tipoInicial(),
                    descricao: l?.descricao ?? '',
                    valor: l ? Number(l.valor) : null,
                    categoria_financeira_id: l?.categoria_financeira_id ?? null,
                    favorecido: l?.favorecido ?? '',
                    data_lancamento: fromApiDate(l?.data_lancamento) ?? new Date(),
                    data_vencimento: fromApiDate(l?.data_vencimento),
                    documento: l?.documento ?? '',
                    status: l?.status ?? 'pendente',
                    data_pagamento: fromApiDate(l?.data_pagamento),
                    forma_pagamento: l?.forma_pagamento ?? null,
                    observacoes: l?.observacoes ?? ''
                });
            });
        });

        // Trocar o tipo invalida a categoria escolhida; marcar como pago sugere a data de hoje.
        this.form.controls.tipo.valueChanges.subscribe(() => {
            const cat = this.categorias().find((c) => c.id === this.form.controls.categoria_financeira_id.value);
            if (cat && cat.tipo !== this.form.controls.tipo.value) this.form.controls.categoria_financeira_id.setValue(null);
        });
        this.form.controls.status.valueChanges.subscribe((s) => {
            if (s === 'pago' && !this.form.controls.data_pagamento.value) this.form.controls.data_pagamento.setValue(new Date());
        });
    }

    salvar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.notify.erro('Preencha os campos obrigatórios (*).');
            return;
        }
        const v = this.form.getRawValue();
        const dados = {
            ...v,
            data_lancamento: toApiDate(v.data_lancamento),
            data_vencimento: toApiDate(v.data_vencimento),
            data_pagamento: v.status === 'pago' ? toApiDate(v.data_pagamento) : null
        } as unknown as Partial<Lancamento>;

        this.salvando.set(true);
        this.service.salvarLancamento(dados, this.lancamento()?.id).subscribe({
            next: () => {
                this.notify.sucesso(this.lancamento() ? 'Lançamento atualizado.' : 'Lançamento registrado.');
                this.salvando.set(false);
                this.visible.set(false);
                this.salvo.emit();
            },
            error: (err) => {
                this.erros.set(errosDaApi(err).campos);
                this.notify.erro(err);
                this.salvando.set(false);
            }
        });
    }
}
