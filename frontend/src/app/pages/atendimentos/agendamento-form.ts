import { AsyncPipe } from '@angular/common';
import { Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { Agendamento, Beneficiario, Profissional } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { AgendamentoService, BeneficiarioService, LookupService, ProfissionalService } from '@/app/core/services/recursos.service';
import { errosDaApi, fromApiDate, toApiDateTime } from '@/app/core/utils';

@Component({
    selector: 'app-agendamento-form',
    standalone: true,
    imports: [ReactiveFormsModule, DialogModule, ButtonModule, SelectModule, DatePickerModule, TextareaModule, AsyncPipe],
    template: `
        <p-dialog [header]="agendamento() ? 'Editar agendamento' : 'Novo agendamento'" [(visible)]="visible" [modal]="true" [style]="{ width: '45rem' }" [breakpoints]="{ '960px': '95vw' }" (onHide)="erros.set({})">
            <form [formGroup]="form" (ngSubmit)="salvar()" id="form-agendamento" class="grid grid-cols-12 gap-4">
                <div class="col-span-12">
                    <label for="benef" class="info-label">Beneficiário *</label>
                    <p-select inputId="benef" formControlName="beneficiario_id" [options]="beneficiarios()" optionLabel="nome" optionValue="id" [filter]="true" filterBy="nome,cpf" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                    @if (erros()['beneficiario_id']) { <small class="field-error">{{ erros()['beneficiario_id'] }}</small> }
                </div>
                <div class="col-span-12">
                    <label for="prof" class="info-label">Profissional *</label>
                    <p-select inputId="prof" formControlName="profissional_id" [options]="profissionais()" optionLabel="nome_completo" optionValue="id" [filter]="true" placeholder="Selecione" styleClass="w-full" appendTo="body" (onChange)="sugerirArea()" />
                    @if (erros()['profissional_id']) { <small class="field-error">{{ erros()['profissional_id'] }}</small> }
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
                    <p-datepicker inputId="data" formControlName="data" dateFormat="dd/mm/yy" [minDate]="hoje" [showIcon]="true" styleClass="w-full" appendTo="body" />
                    @if (erros()['data_hora_agendamento']) { <small class="field-error">{{ erros()['data_hora_agendamento'] }}</small> }
                </div>
                <div class="col-span-12 md:col-span-6">
                    <label for="hora" class="info-label">Horário *</label>
                    <p-select inputId="hora" formControlName="hora_registro" [options]="(horarios$ | async) ?? []" placeholder="Selecione" styleClass="w-full" appendTo="body" />
                </div>
                <div class="col-span-12">
                    <label for="obs" class="info-label">Observações</label>
                    <textarea pTextarea id="obs" formControlName="observacoes_agendamento" rows="3" class="w-full"></textarea>
                </div>
            </form>
            <ng-template #footer>
                <p-button label="Cancelar" icon="pi pi-times" text (click)="visible.set(false)" />
                <p-button label="Agendar" icon="pi pi-check" (onClick)="salvar()" [loading]="salvando()" />
            </ng-template>
        </p-dialog>
    `
})
export class AgendamentoForm {
    private fb = inject(FormBuilder);
    private service = inject(AgendamentoService);
    private beneficiarioService = inject(BeneficiarioService);
    private profissionalService = inject(ProfissionalService);
    private lookups = inject(LookupService);
    private notify = inject(NotifyService);

    visible = model(false);
    agendamento = input<Agendamento | null>(null);
    /** Pré-seleciona um profissional (ex.: ao agendar a partir da lista de profissionais). */
    profissionalId = input<number | null>(null);
    salvo = output<Agendamento>();

    areas$ = this.lookups.areas$;
    tipos$ = this.lookups.tiposAtendimento$;
    horarios$ = this.lookups.horarios$;
    hoje = new Date(new Date().setHours(0, 0, 0, 0));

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
        hora_registro: [null as string | null, Validators.required],
        observacoes_agendamento: ['']
    });

    constructor() {
        effect(() => {
            if (!this.visible()) return;
            const a = this.agendamento();
            // untracked: form.reset() lê sinais internos do formulário (touched/pristine);
            // sem isso, qualquer interação com um campo reexecutaria o effect e limparia o form.
            untracked(() => {
                this.carregarListas();
                this.form.reset({
                    beneficiario_id: a?.beneficiario_id ?? null,
                    profissional_id: a?.profissional_id ?? this.profissionalId(),
                    area_atendimento_id: a?.area_atendimento_id ?? null,
                    tipo_de_atendimento_id: a?.tipo_de_atendimento_id ?? null,
                    data: fromApiDate(a?.data_hora_agendamento),
                    hora_registro: a?.hora_registro ?? null,
                    observacoes_agendamento: a?.observacoes_agendamento ?? ''
                });
            });
        });
    }

    private carregarListas(): void {
        this.beneficiarioService.listar({ status: 'ativo' }).subscribe((l) => this.beneficiarios.set(l));
        this.profissionalService.listar({ status: 'ativo' }).subscribe((l) => {
            this.profissionais.set(l);
            this.sugerirArea();
        });
    }

    /** Usa a área de atuação do profissional como padrão. */
    sugerirArea(): void {
        const prof = this.profissionais().find((p) => p.id === this.form.controls.profissional_id.value);
        if (prof && !this.form.controls.area_atendimento_id.value) {
            this.form.controls.area_atendimento_id.setValue(prof.area_atuacao_id);
        }
    }

    salvar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.notify.erro('Preencha os campos obrigatórios (*).');
            return;
        }
        const { data, ...resto } = this.form.getRawValue();
        const dados = { ...resto, data_hora_agendamento: toApiDateTime(data, resto.hora_registro) } as unknown as Partial<Agendamento>;

        this.salvando.set(true);
        this.service.salvar(dados, this.agendamento()?.id).subscribe({
            next: (a) => {
                this.notify.sucesso(this.agendamento() ? 'Agendamento atualizado.' : 'Agendamento criado.');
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
