import { CommonModule } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { PERFIS } from '@/app/core/models';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { MenuModule } from 'primeng/menu';
import { OverlayBadgeModule } from 'primeng/overlaybadge';
import { StyleClassModule } from 'primeng/styleclass';
import { filter, interval, startWith } from 'rxjs';
import { AuthService } from '@/app/core/auth/auth.service';
import { NotificacaoService } from '@/app/core/services/recursos.service';
import { LayoutService } from '@/app/layout/service/layout.service';
import { AppConfigurator } from './app.configurator';

@Component({
    selector: 'app-topbar',
    standalone: true,
    imports: [RouterModule, CommonModule, StyleClassModule, AppConfigurator, MenuModule, OverlayBadgeModule],
    template: ` <div class="layout-topbar">
        <div class="layout-topbar-logo-container">
            <button class="layout-menu-button layout-topbar-action" (click)="layoutService.onMenuToggle()" aria-label="Abrir menu">
                <i class="pi pi-bars"></i>
            </button>
            <a class="layout-topbar-logo" routerLink="/">
                <img src="imgs/logo-simbolo.png" alt="" class="h-11" />
                <span class="flex flex-col leading-none">
                    <span class="text-[0.6rem] tracking-[0.25em] uppercase text-muted-color font-semibold">Projeto Social</span>
                    <span class="text-lg font-bold" style="color: var(--primary-color)">Graça em <span class="graca-script text-2xl">Movimento</span></span>
                </span>
            </a>
        </div>

        <div class="layout-topbar-actions">
            <div class="layout-config-menu">
                <button type="button" class="layout-topbar-action" (click)="toggleDarkMode()" aria-label="Alternar tema">
                    <i [ngClass]="{ 'pi ': true, 'pi-moon': layoutService.isDarkTheme(), 'pi-sun': !layoutService.isDarkTheme() }"></i>
                </button>
                <div class="relative">
                    <button
                        class="layout-topbar-action layout-topbar-action-highlight"
                        pStyleClass="@next"
                        enterFromClass="hidden"
                        enterActiveClass="animate-scalein"
                        leaveToClass="hidden"
                        leaveActiveClass="animate-fadeout"
                        [hideOnOutsideClick]="true"
                        aria-label="Cores"
                    >
                        <i class="pi pi-palette"></i>
                    </button>
                    <app-configurator />
                </div>
            </div>

            <button class="layout-topbar-menu-button layout-topbar-action" pStyleClass="@next" enterFromClass="hidden" enterActiveClass="animate-scalein" leaveToClass="hidden" leaveActiveClass="animate-fadeout" [hideOnOutsideClick]="true">
                <i class="pi pi-ellipsis-v"></i>
            </button>

            <div class="layout-topbar-menu hidden lg:block">
                <div class="layout-topbar-menu-content">
                    <button type="button" class="layout-topbar-action" routerLink="/notificacoes" aria-label="Notificações">
                        @if (naoLidas() > 0) {
                            <p-overlaybadge [value]="naoLidas()" severity="danger">
                                <i class="pi pi-bell"></i>
                            </p-overlaybadge>
                        } @else {
                            <i class="pi pi-bell"></i>
                        }
                        <span>Notificações</span>
                    </button>
                    <button type="button" class="layout-topbar-action" (click)="menuUsuario.toggle($event)" aria-label="Conta">
                        <i class="pi pi-user"></i>
                        <span>{{ auth.user()?.name }} <small class="text-muted-color">· {{ rotuloPerfil() }}</small></span>
                    </button>
                    <p-menu #menuUsuario [model]="itensUsuario" [popup]="true" appendTo="body" />
                </div>
            </div>
        </div>
    </div>`
})
export class AppTopbar implements OnInit {
    layoutService = inject(LayoutService);
    auth = inject(AuthService);
    private notificacoes = inject(NotificacaoService);
    private router = inject(Router);
    private destroyRef = inject(DestroyRef);

    naoLidas = signal(0);
    rotuloPerfil = computed(() => PERFIS.find((p) => p.value === this.auth.user()?.perfil)?.label ?? '');

    itensUsuario: MenuItem[] = [
        { label: 'Meu perfil', icon: 'pi pi-user-edit', routerLink: '/perfil' },
        { separator: true },
        { label: 'Sair', icon: 'pi pi-sign-out', command: () => this.auth.logout() }
    ];

    ngOnInit(): void {
        // Atualiza o contador a cada 2 minutos e sempre que o usuário troca de página.
        interval(120_000)
            .pipe(startWith(0), takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.atualizarContagem());

        this.router.events
            .pipe(
                filter((e) => e instanceof NavigationEnd),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(() => this.atualizarContagem());
    }

    toggleDarkMode() {
        this.layoutService.layoutConfig.update((state) => ({ ...state, darkTheme: !state.darkTheme }));
    }

    private atualizarContagem(): void {
        this.notificacoes.contagem().subscribe({ next: ({ nao_lidas }) => this.naoLidas.set(nao_lidas), error: () => undefined });
    }
}
