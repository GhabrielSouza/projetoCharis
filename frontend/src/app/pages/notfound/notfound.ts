import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AppFloatingConfigurator } from '@/app/layout/component/app.floatingconfigurator';

@Component({
    selector: 'app-notfound',
    standalone: true,
    imports: [RouterModule, AppFloatingConfigurator, ButtonModule],
    template: ` <app-floating-configurator />
        <div class="flex items-center justify-center min-h-screen overflow-hidden bg-surface-50 dark:bg-surface-950">
            <div class="flex flex-col items-center justify-center text-center gap-4 p-8">
                <img src="imgs/logo-graca.png" alt="Projeto Social Graça em Movimento" class="w-48 mb-4" />
                <span class="text-primary font-bold text-6xl">404</span>
                <h1 class="text-surface-900 dark:text-surface-0 font-bold text-3xl m-0">Página não encontrada</h1>
                <span class="text-muted-color">O endereço acessado não existe.</span>
                <p-button label="Voltar ao início" icon="pi pi-home" routerLink="/" />
            </div>
        </div>`
})
export class Notfound {}
