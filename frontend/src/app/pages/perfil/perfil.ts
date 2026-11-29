import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { AuthService } from '@/app/core/auth/auth.service';
import { NotifyService } from '@/app/core/notify.service';
import { errosDaApi } from '@/app/core/utils';

@Component({
    selector: 'app-perfil',
    standalone: true,
    imports: [ReactiveFormsModule, InputTextModule, PasswordModule, ButtonModule],
    template: `
        <h1 class="page-title mb-6">Meu perfil</h1>

        <div class="grid grid-cols-12 gap-6">
            <div class="col-span-12 lg:col-span-6">
                <form class="card h-full mb-0 flex flex-col gap-4" [formGroup]="perfil" (ngSubmit)="salvarPerfil()">
                    <div class="font-semibold text-xl">Dados da conta</div>
                    <div>
                        <label for="name" class="info-label">Nome</label>
                        <input pInputText id="name" formControlName="name" class="w-full" />
                        @if (errosPerfil()['name']) { <small class="field-error">{{ errosPerfil()['name'] }}</small> }
                    </div>
                    <div>
                        <label for="email" class="info-label">E-mail</label>
                        <input pInputText id="email" type="email" formControlName="email" class="w-full" />
                        @if (errosPerfil()['email']) { <small class="field-error">{{ errosPerfil()['email'] }}</small> }
                    </div>
                    <div class="flex justify-end">
                        <p-button type="submit" label="Salvar dados" icon="pi pi-check" [loading]="salvandoPerfil()" [disabled]="perfil.invalid" />
                    </div>
                </form>
            </div>

            <div class="col-span-12 lg:col-span-6">
                <form class="card h-full mb-0 flex flex-col gap-4" [formGroup]="senha" (ngSubmit)="alterarSenha()">
                    <div class="font-semibold text-xl">Alterar senha</div>
                    <div>
                        <label for="atual" class="info-label">Senha atual</label>
                        <p-password inputId="atual" formControlName="current_password" [feedback]="false" [toggleMask]="true" [fluid]="true" autocomplete="current-password" />
                        @if (errosSenha()['current_password']) { <small class="field-error">{{ errosSenha()['current_password'] }}</small> }
                    </div>
                    <div>
                        <label for="nova" class="info-label">Nova senha (mínimo 8 caracteres)</label>
                        <p-password inputId="nova" formControlName="password" [toggleMask]="true" [fluid]="true" autocomplete="new-password" />
                        @if (errosSenha()['password']) { <small class="field-error">{{ errosSenha()['password'] }}</small> }
                    </div>
                    <div>
                        <label for="conf" class="info-label">Confirmar nova senha</label>
                        <p-password inputId="conf" formControlName="password_confirmation" [feedback]="false" [toggleMask]="true" [fluid]="true" autocomplete="new-password" />
                    </div>
                    <div class="flex justify-end">
                        <p-button type="submit" label="Alterar senha" icon="pi pi-lock" [loading]="salvandoSenha()" [disabled]="senha.invalid" />
                    </div>
                </form>
            </div>
        </div>
    `
})
export class Perfil {
    private fb = inject(FormBuilder);
    private auth = inject(AuthService);
    private notify = inject(NotifyService);

    salvandoPerfil = signal(false);
    salvandoSenha = signal(false);
    errosPerfil = signal<Record<string, string>>({});
    errosSenha = signal<Record<string, string>>({});

    perfil = this.fb.nonNullable.group({
        name: [this.auth.user()?.name ?? '', Validators.required],
        email: [this.auth.user()?.email ?? '', [Validators.required, Validators.email]]
    });

    senha = this.fb.nonNullable.group({
        current_password: ['', Validators.required],
        password: ['', [Validators.required, Validators.minLength(8)]],
        password_confirmation: ['', Validators.required]
    });

    salvarPerfil(): void {
        this.salvandoPerfil.set(true);
        this.errosPerfil.set({});
        this.auth.atualizarPerfil(this.perfil.getRawValue()).subscribe({
            next: (r) => {
                this.notify.sucesso(r.message);
                this.salvandoPerfil.set(false);
            },
            error: (e) => {
                this.errosPerfil.set(errosDaApi(e).campos);
                this.notify.erro(e);
                this.salvandoPerfil.set(false);
            }
        });
    }

    alterarSenha(): void {
        this.salvandoSenha.set(true);
        this.errosSenha.set({});
        this.auth.alterarSenha(this.senha.getRawValue()).subscribe({
            next: (r) => {
                this.notify.sucesso(r.message);
                this.senha.reset();
                this.salvandoSenha.set(false);
            },
            error: (e) => {
                this.errosSenha.set(errosDaApi(e).campos);
                this.notify.erro(e);
                this.salvandoSenha.set(false);
            }
        });
    }
}
