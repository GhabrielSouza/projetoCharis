import { AsyncPipe } from '@angular/common';
import { Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AutoCompleteCompleteEvent, AutoCompleteModule } from 'primeng/autocomplete';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { InputMaskModule } from 'primeng/inputmask';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { Beneficiario, Cidade } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { BeneficiarioService, LookupService } from '@/app/core/services/recursos.service';
import { errosDaApi, fromApiDate, toApiDate } from '@/app/core/utils';

@Component({
    selector: 'app-beneficiario-form',
    standalone: true,
    imports: [ReactiveFormsModule, DialogModule, ButtonModule, InputTextModule, InputMaskModule, SelectModule, DatePickerModule, CheckboxModule, TextareaModule, AutoCompleteModule, AsyncPipe],
    template: `
        <p-dialog [header]="beneficiario() ? 'Editar beneficiário' : 'Novo beneficiário'" [(visible)]="visible" [modal]="true" [style]="{ width: '60rem' }" [breakpoints]="{ '960px': '95vw' }" (onHide)="erros.set({})">
            <form [formGroup]="form" (ngSubmit)="salvar()" id="form-beneficiario" class="flex flex-col gap-6">
                @if (opcoes$ | async; as op) {
                    <fieldset class="grid grid-cols-12 gap-4 border-0 p-0 m-0">
                        <legend class="font-semibold text-lg mb-3">Dados pessoais</legend>

                        <div class="col-span-12 md:col-span-8">
                            <label for="nome" class="info-label">Nome completo *</label>
                            <input pInputText id="nome" formControlName="nome" class="w-full" />
                            @if (erros()['nome']) { <small class="field-error">{{ erros()['nome'] }}</small> }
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
                            @if (erros()['sexo']) { <small class="field-error">{{ erros()['sexo'] }}</small> }
                        </div>
                        <div class="col-span-12 md:col-span-4">
                            <label for="tel" class="info-label">Telefone</label>
                            <p-inputmask inputId="tel" mask="(99) 9?9999-9999" formControlName="telefone" styleClass="w-full" [autoClear]="false" />
                        </div>

                        <div class="col-span-12 md:col-span-6">
                            <label for="email" class="info-label">E-mail</label>
                            <input pInputText id="email" type="email" formControlName="email" class="w-full" />
                            @if (erros()['email']) { <small class="field-error">{{ erros()['email'] }}</small> }
                        </div>
                        <div class="col-span-12 md:col-span-6">
                            <label for="esc" class="info-label">Escolaridade</label>
                            <p-select inputId="esc" formControlName="escolaridade" [options]="op.escolaridades" placeholder="Selecione" [showClear]="true" styleClass="w-full" />
                        </div>
                        <div class="col-span-12 md:col-span-6">
                            <label for="ocup" class="info-label">Ocupação</label>
                            <input pInputText id="ocup" formControlName="ocupacao" class="w-full" />
                        </div>
                        <div class="col-span-12 md:col-span-6">
                            <label for="cad" class="info-label">Nº CadÚnico</label>
                            <input pInputText id="cad" formControlName="cadunico" class="w-full" />
                        </div>
                    </fieldset>

                    <fieldset class="grid grid-cols-12 gap-4 border-0 p-0 m-0">
                        <legend class="font-semibold text-lg mb-3">Endereço</legend>
                        <div class="col-span-12 md:col-span-8">
                            <label for="log" class="info-label">Logradouro *</label>
                            <input pInputText id="log" formControlName="endereco_logradouro" class="w-full" />
                            @if (erros()['endereco_logradouro']) { <small class="field-error">{{ erros()['endereco_logradouro'] }}</small> }
                        </div>
                        <div class="col-span-12 md:col-span-4">
                            <label for="num" class="info-label">Número *</label>
                            <input pInputText id="num" formControlName="endereco_numero" class="w-full" />
                            @if (erros()['endereco_numero']) { <small class="field-error">{{ erros()['endereco_numero'] }}</small> }
                        </div>
                        <div class="col-span-12 md:col-span-4">
                            <label for="comp" class="info-label">Complemento</label>
                            <input pInputText id="comp" formControlName="endereco_complemento" class="w-full" />
                        </div>
                        <div class="col-span-12 md:col-span-4">
                            <label for="bairro" class="info-label">Bairro *</label>
                            <input pInputText id="bairro" formControlName="endereco_bairro" class="w-full" />
                            @if (erros()['endereco_bairro']) { <small class="field-error">{{ erros()['endereco_bairro'] }}</small> }
                        </div>
                        <div class="col-span-12 md:col-span-4">
                            <label for="cep" class="info-label">CEP *</label>
                            <p-inputmask inputId="cep" mask="99999-999" formControlName="cep" styleClass="w-full" [autoClear]="false" />
                            @if (erros()['cep']) { <small class="field-error">{{ erros()['cep'] }}</small> }
                        </div>
                        <div class="col-span-12">
                            <label for="cidade" class="info-label">Cidade *</label>
                            <p-autocomplete
                                inputId="cidade"
                                formControlName="cidade"
                                [suggestions]="cidades()"
                                (completeMethod)="buscarCidades($event)"
                                [optionLabel]="'nome'"
                                [forceSelection]="true"
                                [minLength]="2"
                                placeholder="Digite para buscar..."
                                styleClass="w-full"
                                [inputStyleClass]="'w-full'"
                            >
                                <ng-template #item let-cidade>{{ cidade.nome }} / {{ cidade.estado?.sigla }}</ng-template>
                            </p-autocomplete>
                            @if (erros()['cidade_id']) { <small class="field-error">{{ erros()['cidade_id'] }}</small> }
                        </div>
                    </fieldset>

                    <fieldset class="grid grid-cols-12 gap-4 border-0 p-0 m-0">
                        <legend class="font-semibold text-lg mb-3">Limitações e observações</legend>
                        <div class="col-span-12 flex flex-wrap gap-6">
                            @for (lim of op.limitacoes; track lim) {
                                <div class="flex items-center gap-2">
                                    <p-checkbox [inputId]="'lim-' + lim" [value]="lim" formControlName="limitacoes" />
                                    <label [for]="'lim-' + lim">{{ lim }}</label>
                                </div>
                            }
                        </div>
                        <div class="col-span-12">
                            <label for="outras" class="info-label">Outras limitações</label>
                            <input pInputText id="outras" formControlName="outras_limitacoes" class="w-full" />
                        </div>
                        <div class="col-span-12">
                            <label for="obs" class="info-label">Observações</label>
                            <textarea pTextarea id="obs" formControlName="observacoes" rows="3" class="w-full"></textarea>
                        </div>
                    </fieldset>
                }
            </form>

            <ng-template #footer>
                <p-button label="Cancelar" icon="pi pi-times" text (click)="visible.set(false)" />
                <p-button label="Salvar" icon="pi pi-check" (onClick)="salvar()" [loading]="salvando()" />
            </ng-template>
        </p-dialog>
    `
})
export class BeneficiarioForm {
    private fb = inject(FormBuilder);
    private service = inject(BeneficiarioService);
    private lookups = inject(LookupService);
    private notify = inject(NotifyService);

    visible = model(false);
    beneficiario = input<Beneficiario | null>(null);
    salvo = output<Beneficiario>();

    opcoes$ = this.lookups.opcoes$;
    hoje = new Date();
    cidades = signal<Cidade[]>([]);
    erros = signal<Record<string, string>>({});
    salvando = signal(false);

    form = this.fb.group({
        nome: ['', Validators.required],
        cpf: ['', Validators.required],
        data_nascimento: [null as Date | null, Validators.required],
        sexo: [null as string | null, Validators.required],
        telefone: [''],
        email: [''],
        escolaridade: [null as string | null],
        ocupacao: [''],
        cadunico: [''],
        endereco_logradouro: ['', Validators.required],
        endereco_numero: ['', Validators.required],
        endereco_complemento: [''],
        endereco_bairro: ['', Validators.required],
        cep: ['', Validators.required],
        cidade: [null as Cidade | null, Validators.required],
        limitacoes: [[] as string[]],
        outras_limitacoes: [''],
        observacoes: ['']
    });

    constructor() {
        // Preenche (ou limpa) o formulário sempre que o diálogo abre.
        effect(() => {
            if (!this.visible()) return;
            const b = this.beneficiario();
            // untracked: form.reset() lê sinais internos do formulário (touched/pristine);
            // sem isso, qualquer interação com um campo reexecutaria o effect e limparia o form.
            untracked(() => {
                this.form.reset({
                    nome: b?.nome ?? '',
                    cpf: b?.cpf ?? '',
                    data_nascimento: fromApiDate(b?.data_nascimento),
                    sexo: b?.sexo ?? null,
                    telefone: b?.telefone ?? '',
                    email: b?.email ?? '',
                    escolaridade: b?.escolaridade ?? null,
                    ocupacao: b?.ocupacao ?? '',
                    cadunico: b?.cadunico ?? '',
                    endereco_logradouro: b?.endereco_logradouro ?? '',
                    endereco_numero: b?.endereco_numero ?? '',
                    endereco_complemento: b?.endereco_complemento ?? '',
                    endereco_bairro: b?.endereco_bairro ?? '',
                    cep: b?.cep ?? '',
                    cidade: b?.cidade ?? null,
                    limitacoes: b?.limitacoes ?? [],
                    outras_limitacoes: b?.outras_limitacoes ?? '',
                    observacoes: b?.observacoes ?? ''
                });
            });
        });
    }

    buscarCidades(e: AutoCompleteCompleteEvent): void {
        this.lookups.cidades(e.query).subscribe((c) => this.cidades.set(c));
    }

    salvar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.notify.erro('Preencha os campos obrigatórios (*).');
            return;
        }

        const { cidade, data_nascimento, ...resto } = this.form.getRawValue();
        const dados = {
            ...resto,
            cidade_id: cidade?.id,
            data_nascimento: toApiDate(data_nascimento)
        } as unknown as Partial<Beneficiario>;

        this.salvando.set(true);
        this.service.salvar(dados, this.beneficiario()?.id).subscribe({
            next: (b) => {
                this.notify.sucesso(this.beneficiario() ? 'Beneficiário atualizado.' : 'Beneficiário cadastrado.');
                this.salvando.set(false);
                this.visible.set(false);
                this.salvo.emit(b);
            },
            error: (err) => {
                this.erros.set(errosDaApi(err).campos);
                this.notify.erro(err);
                this.salvando.set(false);
            }
        });
    }
}
