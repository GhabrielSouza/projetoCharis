import { AsyncPipe } from '@angular/common';
import { Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { InputMaskModule } from 'primeng/inputmask';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { Profissional } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { LookupService, ProfissionalService } from '@/app/core/services/recursos.service';
import { errosDaApi, fromApiDate, toApiDate } from '@/app/core/utils';

@Component({
    selector: 'app-profissional-form',
    standalone: true,
    imports: [ReactiveFormsModule, DialogModule, ButtonModule, InputTextModule, InputMaskModule, SelectModule, DatePickerModule, TextareaModule, AsyncPipe],
    template: `
        <p-dialog [header]="profissional() ? 'Editar profissional' : 'Novo profissional'" [(visible)]="visible" [modal]="true" [style]="{ width: '50rem' }" [breakpoints]="{ '960px': '95vw' }" (onHide)="erros.set({})">
            <form [formGroup]="form" (ngSubmit)="salvar()" id="form-profissional" class="grid grid-cols-12 gap-4">
                @if (opcoes$ | async; as op) {
                    <div class="col-span-12 md:col-span-8">
                        <label for="nome" class="info-label">Nome completo *</label>
                        <input pInputText id="nome" formControlName="nome_completo" class="w-full" />
                        @if (erros()['nome_completo']) { <small class="field-error">{{ erros()['nome_completo'] }}</small> }
                    </div>
                    <div class="col-span-12 md:col-span-4">
                        <label for="cpf" class="info-label">CPF *</label>
                        <p-inputmask inputId="cpf" mask="999.999.999-99" formControlName="cpf" styleClass="w-full" [autoClear]="false" />
                        @if (erros()['cpf']) { <small class="field-error">{{ erros()['cpf'] }}</small> }
                    </div>
                    <div class="col-span-12 md:col-span-4">
                        <label for="nasc" class="info-label">Data de nascimento *</label>
                        <p-datepicker inputId="nasc" formControlName="data_nascimento" dateFormat="dd/mm/yy" [maxDate]="hoje" [showIcon]="true" styleClass="w-full" />
                        @if (erros()['data_nascimento']) { <small class="field-error">{{ erros()['data_nascimento'] }}</small> }
                    </div>
                    <div class="col-span-12 md:col-span-4">
                        <label for="sexo" class="info-label">Sexo *</label>
                        <p-select inputId="sexo" formControlName="sexo" [options]="op.sexos" placeholder="Selecione" styleClass="w-full" />
                    </div>
                    <div class="col-span-12 md:col-span-4">
                        <label for="tel" class="info-label">Telefone *</label>
                        <p-inputmask inputId="tel" mask="(99) 9?9999-9999" formControlName="telefone" styleClass="w-full" [autoClear]="false" />
                        @if (erros()['telefone']) { <small class="field-error">{{ erros()['telefone'] }}</small> }
                    </div>
                    <div class="col-span-12 md:col-span-6">
                        <label for="email" class="info-label">E-mail</label>
                        <input pInputText id="email" type="email" formControlName="email" class="w-full" />
                        @if (erros()['email']) { <small class="field-error">{{ erros()['email'] }}</small> }
                    </div>
                    <div class="col-span-12 md:col-span-6">
                        <label for="reg" class="info-label">Nº de registro (CRM, CRP, COREN...) *</label>
                        <input pInputText id="reg" formControlName="numero_registro" class="w-full" />
                        @if (erros()['numero_registro']) { <small class="field-error">{{ erros()['numero_registro'] }}</small> }
                    </div>
                    <div class="col-span-12 md:col-span-6">
                        <label for="perfil" class="info-label">Perfil *</label>
                        <p-select inputId="perfil" formControlName="perfil" [options]="op.perfis" placeholder="Selecione" styleClass="w-full" />
                    </div>
                    <div class="col-span-12 md:col-span-6">
                        <label for="area" class="info-label">Área de atuação *</label>
                        <p-select inputId="area" formControlName="area_atuacao_id" [options]="(areas$ | async) ?? []" optionLabel="nome_area" optionValue="id" placeholder="Selecione" [filter]="true" styleClass="w-full" />
                        @if (erros()['area_atuacao_id']) { <small class="field-error">{{ erros()['area_atuacao_id'] }}</small> }
                    </div>
                    <div class="col-span-12">
                        <label for="obs" class="info-label">Observações</label>
                        <textarea pTextarea id="obs" formControlName="observacoes" rows="3" class="w-full"></textarea>
                    </div>
                }
            </form>
            <ng-template #footer>
                <p-button label="Cancelar" icon="pi pi-times" text (click)="visible.set(false)" />
                <p-button label="Salvar" icon="pi pi-check" (onClick)="salvar()" [loading]="salvando()" />
            </ng-template>
        </p-dialog>
    `
})
export class ProfissionalForm {
    private fb = inject(FormBuilder);
    private service = inject(ProfissionalService);
    private lookups = inject(LookupService);
    private notify = inject(NotifyService);

    visible = model(false);
    profissional = input<Profissional | null>(null);
    salvo = output<Profissional>();

    opcoes$ = this.lookups.opcoes$;
    areas$ = this.lookups.areas$;
    hoje = new Date();
    erros = signal<Record<string, string>>({});
    salvando = signal(false);

    form = this.fb.group({
        nome_completo: ['', Validators.required],
        cpf: ['', Validators.required],
        data_nascimento: [null as Date | null, Validators.required],
        sexo: [null as string | null, Validators.required],
        telefone: ['', Validators.required],
        email: [''],
        numero_registro: ['', Validators.required],
        perfil: [null as string | null, Validators.required],
        area_atuacao_id: [null as number | null, Validators.required],
        observacoes: ['']
    });

    constructor() {
        effect(() => {
            if (!this.visible()) return;
            const p = this.profissional();
            // untracked: form.reset() lê sinais internos do formulário (touched/pristine);
            // sem isso, qualquer interação com um campo reexecutaria o effect e limparia o form.
            untracked(() => {
                this.form.reset({
                    nome_completo: p?.nome_completo ?? '',
                    cpf: p?.cpf ?? '',
                    data_nascimento: fromApiDate(p?.data_nascimento),
                    sexo: p?.sexo ?? null,
                    telefone: p?.telefone ?? '',
                    email: p?.email ?? '',
                    numero_registro: p?.numero_registro ?? '',
                    perfil: p?.perfil ?? null,
                    area_atuacao_id: p?.area_atuacao_id ?? null,
                    observacoes: p?.observacoes ?? ''
                });
            });
        });
    }

    salvar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.notify.erro('Preencha os campos obrigatórios (*).');
            return;
        }
        const { data_nascimento, ...resto } = this.form.getRawValue();
        const dados = { ...resto, data_nascimento: toApiDate(data_nascimento) } as unknown as Partial<Profissional>;

        this.salvando.set(true);
        this.service.salvar(dados, this.profissional()?.id).subscribe({
            next: (p) => {
                this.notify.sucesso(this.profissional() ? 'Profissional atualizado.' : 'Profissional cadastrado.');
                this.salvando.set(false);
                this.visible.set(false);
                this.salvo.emit(p);
            },
            error: (err) => {
                this.erros.set(errosDaApi(err).campos);
                this.notify.erro(err);
                this.salvando.set(false);
            }
        });
    }
}
