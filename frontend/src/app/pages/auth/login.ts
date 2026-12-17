import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { AuthService } from '@/app/core/auth/auth.service';
import { errosDaApi } from '@/app/core/utils';
import { AppFloatingConfigurator } from '@/app/layout/component/app.floatingconfigurator';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [ButtonModule, InputTextModule, PasswordModule, ReactiveFormsModule, MessageModule, AppFloatingConfigurator],
    template: `
        <app-floating-configurator />
        <div class="bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-screen overflow-hidden">
            <div class="flex flex-col items-center justify-center">
                <div style="border-radius: 56px; padding: 0.3rem; background: linear-gradient(180deg, var(--graca-ouro) 10%, rgba(212, 154, 47, 0) 30%)">
                    <div class="w-full bg-surface-0 dark:bg-surface-900 py-12 px-8 sm:px-20" style="border-radius: 53px">
                        <div class="text-center mb-8">
                            <img src="imgs/logo-graca.png" alt="Projeto Social Graça em Movimento" class="mb-6 mx-auto w-60" />
                            <div class="text-surface-900 dark:text-surface-0 text-3xl font-medium mb-3">Bem-vindo(a)!</div>
                            <span class="text-muted-color font-medium">Entre para continuar</span>
                        </div>

                        <form [formGroup]="form" (ngSubmit)="entrar()" class="w-full md:w-120">
                            @if (erro()) {
                                <p-message severity="error" styleClass="mb-6">{{ erro() }}</p-message>
                            }

                            <label for="email" class="block text-surface-900 dark:text-surface-0 text-xl font-medium mb-2">E-mail</label>
                            <input pInputText id="email" type="email" autocomplete="username" placeholder="seu@email.com" class="w-full mb-8" formControlName="email" />

                            <label for="password" class="block text-surface-900 dark:text-surface-0 font-medium text-xl mb-2">Senha</label>
                            <p-password inputId="password" formControlName="password" placeholder="Senha" autocomplete="current-password" [toggleMask]="true" styleClass="mb-8" [fluid]="true" [feedback]="false" />

                            <p-button type="submit" label="Entrar" styleClass="w-full" [loading]="carregando()" [disabled]="form.invalid" />
                        </form>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class Login {
    private fb = inject(FormBuilder);
    private auth = inject(AuthService);
    private router = inject(Router);

    carregando = signal(false);
    erro = signal<string | null>(null);

    form = this.fb.nonNullable.group({
        email: ['', [Validators.required, Validators.email]],
        password: ['', Validators.required]
    });

    entrar(): void {
        if (this.form.invalid) return;
        this.carregando.set(true);
        this.erro.set(null);

        const { email, password } = this.form.getRawValue();
        this.auth.login(email, password).subscribe({
            next: () => this.router.navigateByUrl(this.auth.paginaInicial()),
            error: (err) => {
                this.erro.set(errosDaApi(err).mensagem);
                this.carregando.set(false);
            }
        });
    }
}
