import { Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { TooltipModule } from 'primeng/tooltip';
import { CategoriaFinanceira, TipoLancamento } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { FinanceiroService } from '@/app/core/services/recursos.service';
import { errosDaApi } from '@/app/core/utils';

@Component({
    selector: 'app-categorias-financeiras',
    standalone: true,
    imports: [TableModule, ButtonModule, TagModule, TooltipModule, DialogModule, InputTextModule, SelectButtonModule, ToggleSwitchModule, ReactiveFormsModule],
    template: `
        <div class="flex justify-end mb-4">
            <p-button label="Nova categoria" icon="pi pi-plus" [outlined]="true" (onClick)="abrir()" />
        </div>
        <p-table [value]="categorias()" [rowHover]="true" rowGroupMode="subheader" groupRowsBy="tipo">
            <ng-template #header>
                <tr><th>Categoria</th><th>Lançamentos</th><th>Situação</th><th style="width: 8rem"></th></tr>
            </ng-template>
            <ng-template #groupheader let-c>
                <tr>
                    <td colspan="4" class="font-bold">
                        <i class="pi mr-2" [class]="c.tipo === 'receita' ? 'pi-arrow-down-left text-green-500' : 'pi-arrow-up-right text-red-500'"></i>
                        {{ c.tipo === 'receita' ? 'Receitas' : 'Despesas' }}
                    </td>
                </tr>
            </ng-template>
            <ng-template #body let-c>
                <tr [class.opacity-60]="!c.ativo">
                    <td>{{ c.nome }}</td>
                    <td>{{ c.lancamentos_count ?? 0 }}</td>
                    <td><p-tag [value]="c.ativo ? 'Ativa' : 'Inativa'" [severity]="c.ativo ? 'success' : 'secondary'" /></td>
                    <td class="text-right whitespace-nowrap">
                        <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" pTooltip="Editar" (onClick)="abrir(c)" />
                        <p-button icon="pi pi-trash" [rounded]="true" [text]="true" severity="danger" pTooltip="Excluir" [disabled]="!!c.lancamentos_count" (onClick)="excluir(c)" />
                    </td>
                </tr>
            </ng-template>
        </p-table>

        <p-dialog [header]="editando() ? 'Editar categoria' : 'Nova categoria'" [(visible)]="dialogo" [modal]="true" [style]="{ width: '28rem' }">
            <form [formGroup]="form" (ngSubmit)="salvar()" id="form-categoria" class="flex flex-col gap-4">
                <p-selectbutton formControlName="tipo" [options]="tipos" optionLabel="label" optionValue="value" [allowEmpty]="false" />
                <div>
                    <label for="nome-cat" class="info-label">Nome *</label>
                    <input pInputText id="nome-cat" formControlName="nome" class="w-full" />
                    @if (erros()['nome']) { <small class="field-error">{{ erros()['nome'] }}</small> }
                    @if (erros()['tipo']) { <small class="field-error">{{ erros()['tipo'] }}</small> }
                </div>
                <div class="flex items-center gap-2">
                    <p-toggleswitch inputId="ativo" formControlName="ativo" />
                    <label for="ativo">Ativa (aparece ao lançar)</label>
                </div>
            </form>
            <ng-template #footer>
                <p-button label="Cancelar" text (click)="dialogo.set(false)" />
                <p-button label="Salvar" icon="pi pi-check" (onClick)="salvar()" [loading]="salvando()" />
            </ng-template>
        </p-dialog>
    `
})
export class CategoriasFinanceiras {
    private service = inject(FinanceiroService);
    private notify = inject(NotifyService);
    private fb = inject(FormBuilder);

    categorias = input<CategoriaFinanceira[]>([]);
    alterado = output<void>();

    dialogo = signal(false);
    editando = signal<CategoriaFinanceira | null>(null);
    salvando = signal(false);
    erros = signal<Record<string, string>>({});

    tipos = [
        { label: 'Receita', value: 'receita' },
        { label: 'Despesa', value: 'despesa' }
    ];

    form = this.fb.nonNullable.group({
        nome: ['', Validators.required],
        tipo: ['despesa' as TipoLancamento],
        ativo: [true]
    });

    abrir(c?: CategoriaFinanceira): void {
        this.editando.set(c ?? null);
        this.erros.set({});
        this.form.reset({ nome: c?.nome ?? '', tipo: c?.tipo ?? 'despesa', ativo: c?.ativo ?? true });
        this.dialogo.set(true);
    }

    salvar(): void {
        if (this.form.invalid) return;
        this.salvando.set(true);
        this.service.salvarCategoria(this.form.getRawValue(), this.editando()?.id).subscribe({
            next: () => {
                this.notify.sucesso('Categoria salva.');
                this.salvando.set(false);
                this.dialogo.set(false);
                this.alterado.emit();
            },
            error: (e) => {
                this.erros.set(errosDaApi(e).campos);
                this.notify.erro(e);
                this.salvando.set(false);
            }
        });
    }

    excluir(c: CategoriaFinanceira): void {
        this.notify.confirmar(
            `Excluir a categoria <b>${c.nome}</b>?`,
            () =>
                this.service.excluirCategoria(c.id).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.alterado.emit();
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Excluir' }
        );
    }
}
