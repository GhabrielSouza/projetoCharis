import { AsyncPipe } from '@angular/common';
import { Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { Atendimento, Beneficiario, Profissional } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { AtendimentoService, BeneficiarioService, LookupService, ProfissionalService } from '@/app/core/services/recursos.service';
import { errosDaApi, fromApiDate, toApiDateTime } from '@/app/core/utils';

@Component({
    selector: 'app-atendimento-form',
    standalone: true,
    imports: [ReactiveFormsModule, DialogModule, ButtonModule, SelectModule, DatePickerModule, TextareaModule, AsyncPipe],
    template: `
        <p-dialog [header]="atendimento() ? 'Editar atendimento' : 'Registrar atendimento'" [(visible)]="visible" [modal]="true" [style]="{ width: '45rem' }" [breakpoints]="{ '960px': '95vw' }" (onHide)="erros.set({})">
            <form [formGroup]="form" (ngSubmit)="salvar()" id="form-atendimento" class="grid grid-cols-12 gap-4">
                <div class="col-span-12">
                    <label for="benef" class="info-label">Beneficiário *</label>
                    <p-select inputId="benef" formControlName="beneficiario_id" [options]="beneficiarios()" optionLabel="nome" optionValue="id" [filter]="true" filterBy="nome,cpf" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                    @if (erros()['beneficiario_id']) { <small class="field-error">{{ erros()['beneficiario_id'] }}</small> }
                </div>
                <div class="col-span-12">
                    <label for="prof" class="info-label">Profissional *</label>
                    <p-select inputId="prof" formControlName="profissional_id" [options]="profissionais()" optionLabel="nome_completo" optionValue="id" [filter]="true" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                </div>
                <div class="col-span-12 md:col-span-6">
                    <label for="area" class="info-label">Área *</label>
                    <p-select inputId="area" formControlName="area_atendimento_id" [options]="(areas$ | async) ?? []" optionLabel="nome_area" optionValue="id" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                </div>
                <div class="col-span-12 md:col-span-6">
                    <label for="tipo" class="info-label">Tipo de atendimento *</label>
                    <p-select inputId="tipo" formControlName="tipo_de_atendimento_id" [options]="(tipos$ | async) ?? []" optionLabel="nome" optionValue="id" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                </div>
                <div class="col-span-12 md:col-span-6">
                    <label for="data" class="info-label">Data *</label>
                    <p-datepicker inputId="data" formControlName="data" dateFormat="dd/mm/yy" [maxDate]="hoje" [showIcon]="true" styleClass="w-full" appendTo="body" />
                    @if (erros()['data_hora_atendimento']) { <small class="field-error">{{ erros()['data_hora_atendimento'] }}</small> }
                </div>
                <div class="col-span-12 md:col-span-6">
                    <label for="hora" class="info-label">Horário *</label>
                    <p-select inputId="hora" formControlName="hora_registro" [options]="(horarios$ | async) ?? []" placeholder="Selecione" [editable]="true" styleClass="w-full" appendTo="body" />
                    @if (erros()['hora_registro']) { <small class="field-error">{{ erros()['hora_registro'] }}</small> }
                </div>
                <div class="col-span-12">
                    <label for="desc" class="info-label">Descrição do atendimento *</label>
                    <textarea pTextarea id="desc" formControlName="descricao_atendimento" rows="4" class="w-full"></textarea>
                    @if (erros()['descricao_atendimento']) { <small class="field-error">{{ erros()['descricao_atendimento'] }}</small> }
                </div>
            </form>
            <ng-template #footer>
                <p-button label="Cancelar" icon="pi pi-times" text (click)="visible.set(false)" />
                <p-button label="Salvar" icon="pi pi-check" (onClick)="salvar()" [loading]="salvando()" />
            </ng-template>
        </p-dialog>
    `
})
export class AtendimentoForm {
    private fb = inject(FormBuilder);
    private service = inject(AtendimentoService);
    private beneficiarioService = inject(BeneficiarioService);
    private profissionalService = inject(ProfissionalService);
    private lookups = inject(LookupService);
    private notify = inject(NotifyService);

    visible = model(false);
    atendimento = input<Atendimento | null>(null);
    salvo = output<Atendimento>();

    areas$ = this.lookups.areas$;
    tipos$ = this.lookups.tiposAtendimento$;
    horarios$ = this.lookups.horarios$;
    hoje = new Date();

    beneficiarios = signal<Beneficiario[]>([]);
    profissionais = signal<Profissional[]>([]);
    erros = signal<Record<string, string>>({});
    salvando = signal(false);

    form = this.fb.group({
        beneficiario_id: [null as number | null, Validators.required],
        profissional_id: [null as number | null, Validators.required],
        area_atendimento_id: [null as number | null, Validators.required],
        tipo_de_atendimento_id: [null as number | null, Validators.required],
        data: [null as Date | null, Validators.required],
        hora_registro: [null as string | null, [Validators.required, Validators.pattern(/^\d{2}:\d{2}$/)]],
        descricao_atendimento: ['', Validators.required]
    });

    constructor() {
        effect(() => {
            if (!this.visible()) return;
            const a = this.atendimento();
            // untracked: form.reset() lê sinais internos do formulário (touched/pristine);
            // sem isso, qualquer interação com um campo reexecutaria o effect e limparia o form.
            untracked(() => {
                // Edição precisa listar também inativos, para não "sumir" quem já foi atendido.
                const filtro = a ? {} : { status: 'ativo' };
                this.beneficiarioService.listar(filtro).subscribe((l) => this.beneficiarios.set(l));
                this.profissionalService.listar(filtro).subscribe((l) => this.profissionais.set(l));
                this.form.reset({
                    beneficiario_id: a?.beneficiario_id ?? null,
                    profissional_id: a?.profissional_id ?? null,
                    area_atendimento_id: a?.area_atendimento_id ?? null,
                    tipo_de_atendimento_id: a?.tipo_de_atendimento_id ?? null,
                    data: fromApiDate(a?.data_hora_atendimento) ?? new Date(),
                    hora_registro: a?.hora_registro ?? null,
                    descricao_atendimento: a?.descricao_atendimento ?? ''
                });
            });
        });
    }

    salvar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.notify.erro('Preencha os campos obrigatórios (*). Horário no formato HH:mm.');
            return;
        }
        const { data, ...resto } = this.form.getRawValue();
        const dados = {
            ...resto,
            data_hora_atendimento: toApiDateTime(data, resto.hora_registro),
            agendamento_origem_id: this.atendimento()?.agendamento_origem_id ?? null
        } as unknown as Partial<Atendimento>;

        this.salvando.set(true);
        this.service.salvar(dados, this.atendimento()?.id).subscribe({
            next: (a) => {
                this.notify.sucesso(this.atendimento() ? 'Atendimento atualizado.' : 'Atendimento registrado.');
                this.salvando.set(false);
                this.visible.set(false);
                this.salvo.emit(a);
            },
            error: (err) => {
                this.erros.set(errosDaApi(err).campos);
                this.notify.erro(err);
                this.salvando.set(false);
            }
        });
    }
}
