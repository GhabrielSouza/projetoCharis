import { Routes } from '@angular/router';
import { authGuard, guestGuard, perfilGuard } from './app/core/auth/auth.guard';
import { AppLayout } from './app/layout/component/app.layout';

export const appRoutes: Routes = [
    {
        path: '',
        component: AppLayout,
        canActivate: [authGuard],
        children: [
            // ------------------------------------------------ secretaria (e admin)
            {
                path: '',
                canActivateChild: [perfilGuard('secretario')],
                children: [
                    { path: '', title: 'Dashboard · Graça em Movimento', loadComponent: () => import('./app/pages/dashboard/dashboard').then((m) => m.Dashboard) },
                    { path: 'beneficiarios', title: 'Beneficiários · Graça em Movimento', loadComponent: () => import('./app/pages/beneficiarios/beneficiarios').then((m) => m.Beneficiarios) },
                    { path: 'beneficiarios/:id', title: 'Beneficiário · Graça em Movimento', loadComponent: () => import('./app/pages/beneficiarios/beneficiario-perfil').then((m) => m.BeneficiarioPerfil) },
                    { path: 'profissionais', title: 'Profissionais · Graça em Movimento', loadComponent: () => import('./app/pages/profissionais/profissionais').then((m) => m.Profissionais) },
                    { path: 'profissionais/:id', title: 'Profissional · Graça em Movimento', loadComponent: () => import('./app/pages/profissionais/profissional-perfil').then((m) => m.ProfissionalPerfil) },
                    { path: 'atendimentos', title: 'Atendimentos · Graça em Movimento', loadComponent: () => import('./app/pages/atendimentos/atendimentos').then((m) => m.Atendimentos) },
                    { path: 'cestas', title: 'Cestas básicas · Graça em Movimento', loadComponent: () => import('./app/pages/cestas/cestas').then((m) => m.Cestas) },
                    { path: 'salas', title: 'Salas de aula · Graça em Movimento', loadComponent: () => import('./app/pages/salas/salas').then((m) => m.Salas) },
                    { path: 'salas/:id', title: 'Sala de aula · Graça em Movimento', loadComponent: () => import('./app/pages/salas/sala-detalhe').then((m) => m.SalaDetalhe) },
                    { path: 'relatorios', title: 'Relatórios · Graça em Movimento', loadComponent: () => import('./app/pages/relatorios/relatorios').then((m) => m.Relatorios) }
                ]
            },

            // ------------------------------------------------ tesouraria (e admin)
            { path: 'financeiro', title: 'Financeiro · Graça em Movimento', canActivate: [perfilGuard('tesoureiro')], loadComponent: () => import('./app/pages/financeiro/financeiro').then((m) => m.Financeiro) },

            // ------------------------------------------------ somente admin
            { path: 'auditoria', title: 'Auditoria · Graça em Movimento', canActivate: [perfilGuard()], loadComponent: () => import('./app/pages/auditoria/auditoria').then((m) => m.Auditoria) },
            { path: 'usuarios', title: 'Usuários · Graça em Movimento', canActivate: [perfilGuard()], loadComponent: () => import('./app/pages/usuarios/usuarios').then((m) => m.Usuarios) },

            // ------------------------------------------------ todos
            { path: 'notificacoes', title: 'Notificações · Graça em Movimento', loadComponent: () => import('./app/pages/notificacoes/notificacoes').then((m) => m.Notificacoes) },
            { path: 'perfil', title: 'Meu perfil · Graça em Movimento', loadComponent: () => import('./app/pages/perfil/perfil').then((m) => m.Perfil) }
        ]
    },
    { path: 'auth/login', title: 'Entrar · Graça em Movimento', canActivate: [guestGuard], loadComponent: () => import('./app/pages/auth/login').then((m) => m.Login) },
    { path: 'notfound', title: 'Página não encontrada · Graça em Movimento', loadComponent: () => import('./app/pages/notfound/notfound').then((m) => m.Notfound) },
    { path: '**', redirectTo: '/notfound' }
];
