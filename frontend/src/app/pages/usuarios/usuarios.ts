import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { RadioButtonModule } from 'primeng/radiobutton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToolbarModule } from 'primeng/toolbar';
import { TooltipModule } from 'primeng/tooltip';
import { AuthService } from '@/app/core/auth/auth.service';
import { Mensagem, Perfil, PERFIS, User } from '@/app/core/models';
import { NotifyService } from '@/app/core/notify.service';
import { ApiService } from '@/app/core/services/api.service';
import { errosDaApi } from '@/app/core/utils';

@Component({
    selector: 'app-usuarios',
    standalone: true,
    imports: [TableModule, ToolbarModule, ButtonModule, TagModule, TooltipModule, DialogModule, InputTextModule, PasswordModule, RadioButtonModule, ToggleSwitchModule, ReactiveFormsModule],
    template: `
        <div class="card">
            <p-toolbar styleClass="mb-6">
                <ng-template #start><h1 class="page-title">Usuários</h1></ng-template>
                <ng-template #end><p-button label="Novo usuário" icon="pi pi-plus" (onClick)="abrir()" /></ng-template>
            </p-toolbar>

            <p-table [value]="usuarios()" [loading]="carregando()" [rowHover]="true" [tableStyle]="{ 'min-width': '45rem' }">
                <ng-template #header>
                    <tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Situação</th><th style="width: 8rem"></th></tr>
                </ng-template>
                <ng-template #body let-u>
                    <tr [class.opacity-60]="!u.ativo">
                        <td class="font-medium">{{ u.name }} @if (u.id === auth.user()?.id) { <span class="text-muted-color text-sm">(você)</span> }</td>
                        <td>{{ u.email }}</td>
                        <td><p-tag [value]="rotulo(u.perfil)" [severity]="u.perfil === 'admin' ? 'danger' : u.perfil === 'tesoureiro' ? 'warn' : 'info'" /></td>
                        <td><p-tag [value]="u.ativo ? 'Ativo' : 'Desativado'" [severity]="u.ativo ? 'success' : 'secondary'" /></td>
                        <td class="text-right whitespace-nowrap">
                            <p-button icon="pi pi-pencil" [rounded]="true" [text]="true" pTooltip="Editar" ariaLabel="Editar" (onClick)="abrir(u)" />
                            <p-button icon="pi pi-trash" [rounded]="true" [text]="true" severity="danger" pTooltip="Excluir" ariaLabel="Excluir" [disabled]="u.id === auth.user()?.id" (onClick)="excluir(u)" />
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <p-dialog [header]="editando() ? 'Editar usuário' : 'Novo usuário'" [(visible)]="dialogo" [modal]="true" [style]="{ width: '34rem' }" [breakpoints]="{ '640px': '95vw' }">
            <form [formGroup]="form" (ngSubmit)="salvar()" class="flex flex-col gap-4">
                <div>
                    <label for="u-nome" class="info-label">Nome *</label>
                    <input pInputText id="u-nome" formControlName="name" class="w-full" />
                    @if (erros()['name']) { <small class="field-error">{{ erros()['name'] }}</small> }
                </div>
                <div>
                    <label for="u-email" class="info-label">E-mail (login) *</label>
                    <input pInputText id="u-email" type="email" formControlName="email" class="w-full" />
                    @if (erros()['email']) { <small class="field-error">{{ erros()['email'] }}</small> }
                </div>

                <div>
                    <span class="info-label">Perfil de acesso *</span>
                    <div class="flex flex-col gap-2">
                        @for (p of perfis; track p.value) {
                            <label class="flex items-start gap-2 cursor-pointer">
                                <p-radiobutton [inputId]="'perfil-' + p.value" [value]="p.value" formControlName="perfil" />
                                <span><b>{{ p.label }}</b> <span class="text-muted-color text-sm">— {{ p.descricao }}</span></span>
                            </label>
                        }
                    </div>
                    @if (erros()['perfil']) { <small class="field-error">{{ erros()['perfil'] }}</small> }
                </div>

                <div>
                    <label for="u-senha" class="info-label">{{ editando() ? 'Nova senha (deixe em branco para manter)' : 'Senha *' }}</label>
                    <p-password inputId="u-senha" formControlName="password" [toggleMask]="true" [fluid]="true" autocomplete="new-password" />
                    @if (erros()['password']) { <small class="field-error">{{ erros()['password'] }}</small> }
                </div>
                <div>
                    <label for="u-conf" class="info-label">Confirmar senha</label>
                    <p-password inputId="u-conf" formControlName="password_confirmation" [feedback]="false" [toggleMask]="true" [fluid]="true" autocomplete="new-password" />
                </div>

                @if (editando()) {
                    <div class="flex items-center gap-2">
                        <p-toggleswitch inputId="u-ativo" formControlName="ativo" />
                        <label for="u-ativo">Usuário ativo (pode entrar no sistema)</label>
                    </div>
                    @if (erros()['ativo']) { <small class="field-error">{{ erros()['ativo'] }}</small> }
                }
            </form>
            <ng-template #footer>
                <p-button label="Cancelar" icon="pi pi-times" text (click)="dialogo.set(false)" />
                <p-button label="Salvar" icon="pi pi-check" [loading]="salvando()" (onClick)="salvar()" />
            </ng-template>
        </p-dialog>
    `
})
export class Usuarios implements OnInit {
    private api = inject(ApiService);
    private notify = inject(NotifyService);
    private fb = inject(FormBuilder);
    auth = inject(AuthService);

    perfis = PERFIS;
    usuarios = signal<User[]>([]);
    carregando = signal(true);
    dialogo = signal(false);
    editando = signal<User | null>(null);
    salvando = signal(false);
    erros = signal<Record<string, string>>({});

    form = this.fb.nonNullable.group({
        name: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
        perfil: ['secretario' as Perfil, Validators.required],
        password: [''],
        password_confirmation: [''],
        ativo: [true]
    });

    ngOnInit(): void {
        this.carregar();
    }

    carregar(): void {
        this.api.get<User[]>('usuarios').subscribe({
            next: (l) => {
                this.usuarios.set(l);
                this.carregando.set(false);
            },
            error: (e) => {
                this.notify.erro(e);
                this.carregando.set(false);
            }
        });
    }

    rotulo(perfil: Perfil): string {
        return PERFIS.find((p) => p.value === perfil)?.label ?? perfil;
    }

    abrir(u?: User): void {
        this.editando.set(u ?? null);
        this.erros.set({});
        this.form.reset({ name: u?.name ?? '', email: u?.email ?? '', perfil: u?.perfil ?? 'secretario', password: '', password_confirmation: '', ativo: u?.ativo ?? true });
        this.dialogo.set(true);
    }

    salvar(): void {
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.notify.erro('Preencha nome, e-mail e perfil.');
            return;
        }
        const id = this.editando()?.id;
        const dados = this.form.getRawValue();
        this.salvando.set(true);
        (id ? this.api.put<User>(`usuarios/${id}`, dados) : this.api.post<User>('usuarios', dados)).subscribe({
            next: (u) => {
                this.notify.sucesso(id ? 'Usuário atualizado.' : 'Usuário criado.');
                this.salvando.set(false);
                this.dialogo.set(false);
                // Se o admin alterou o próprio cadastro, atualiza a sessão (nome no topo, menu).
                if (u.id === this.auth.user()?.id) this.auth.atualizarUsuario().subscribe();
                this.carregar();
            },
            error: (e) => {
                this.erros.set(errosDaApi(e).campos);
                this.notify.erro(e);
                this.salvando.set(false);
            }
        });
    }

    excluir(u: User): void {
        this.notify.confirmar(
            `Excluir o usuário <b>${u.name}</b>? Prefira desativar para manter o histórico da auditoria.`,
            () =>
                this.api.delete<Mensagem>(`usuarios/${u.id}`).subscribe({
                    next: (r) => {
                        this.notify.sucesso(r.message);
                        this.carregar();
                    },
                    error: (e) => this.notify.erro(e)
                }),
            { perigo: true, rotulo: 'Excluir' }
        );
    }
}
