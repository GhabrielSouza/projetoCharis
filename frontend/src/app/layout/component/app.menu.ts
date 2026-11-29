import { Component, computed, inject } from '@angular/core';
import { MenuItem } from 'primeng/api';
import { AuthService } from '@/app/core/auth/auth.service';
import { Perfil } from '@/app/core/models';
import { AppMenuitem } from './app.menuitem';

/** Item de menu com os perfis que podem vê-lo (admin vê tudo; sem "perfis" = todos). */
type ItemMenu = MenuItem & { perfis?: Perfil[]; items?: ItemMenu[] };

const MENU: ItemMenu[] = [
    {
        label: 'Início',
        items: [{ label: 'Dashboard', icon: 'pi pi-fw pi-home', routerLink: ['/'], perfis: ['secretario'] }]
    },
    {
        label: 'Cadastros',
        items: [
            { label: 'Beneficiários', icon: 'pi pi-fw pi-users', routerLink: ['/beneficiarios'], perfis: ['secretario'] },
            { label: 'Profissionais', icon: 'pi pi-fw pi-id-card', routerLink: ['/profissionais'], perfis: ['secretario'] }
        ]
    },
    {
        label: 'Serviços',
        items: [
            { label: 'Atendimentos', icon: 'pi pi-fw pi-calendar-clock', routerLink: ['/atendimentos'], perfis: ['secretario'] },
            { label: 'Cestas básicas', icon: 'pi pi-fw pi-shopping-bag', routerLink: ['/cestas'], perfis: ['secretario'] },
            { label: 'Salas de aula', icon: 'pi pi-fw pi-graduation-cap', routerLink: ['/salas'], perfis: ['secretario'] }
        ]
    },
    {
        label: 'Gestão',
        items: [
            { label: 'Financeiro', icon: 'pi pi-fw pi-wallet', routerLink: ['/financeiro'], perfis: ['tesoureiro'] },
            { label: 'Relatórios', icon: 'pi pi-fw pi-file-pdf', routerLink: ['/relatorios'], perfis: ['secretario'] },
            { label: 'Notificações', icon: 'pi pi-fw pi-bell', routerLink: ['/notificacoes'] }
        ]
    },
    {
        label: 'Administração',
        items: [
            { label: 'Usuários', icon: 'pi pi-fw pi-user-edit', routerLink: ['/usuarios'], perfis: [] },
            { label: 'Auditoria', icon: 'pi pi-fw pi-shield', routerLink: ['/auditoria'], perfis: [] }
        ]
    }
];

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [AppMenuitem],
    template: `<ul class="layout-menu">
        @for (item of model(); track item.label) {
            @if (!item.separator) {
                <li app-menuitem [item]="item" [root]="true"></li>
            } @else {
                <li class="menu-separator"></li>
            }
        }
    </ul> `
})
export class AppMenu {
    private auth = inject(AuthService);

    /** Remove itens que o perfil não acessa e seções que ficaram vazias. */
    model = computed<MenuItem[]>(() => {
        this.auth.user();
        const pode = (i: ItemMenu) => !i.perfis || this.auth.temPerfil(...i.perfis);
        return MENU.map((secao) => ({ ...secao, items: (secao.items ?? []).filter(pode) })).filter((secao) => secao.items.length > 0);
    });
}
