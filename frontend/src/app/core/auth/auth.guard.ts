import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { Perfil } from '@/app/core/models';
import { AuthService } from './auth.service';

/**
 * Bloqueia rotas internas para quem não está logado e, antes de liberar,
 * garante que o perfil do usuário está atualizado com o servidor
 * (os guards de perfil das rotas filhas só rodam depois disso).
 */
export const authGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isLoggedIn()) return router.createUrlTree(['/auth/login']);

    return auth.sincronizarUsuario().pipe(
        map(() => true),
        // 401 já limpa a sessão no interceptor; outros erros (servidor fora) mantêm a sessão local.
        catchError(() => of(auth.isLoggedIn() ? true : router.createUrlTree(['/auth/login'])))
    );
};

/** Evita que um usuário logado volte para a tela de login. */
export const guestGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    return auth.isLoggedIn() ? inject(Router).createUrlTree([auth.paginaInicial()]) : true;
};

/**
 * Libera a rota só para os perfis informados (admin sempre passa).
 * Quem não tem acesso é levado para a página inicial do próprio perfil.
 */
export const perfilGuard = (...perfis: Perfil[]): CanActivateFn => () => {
    const auth = inject(AuthService);
    return auth.temPerfil(...perfis) ? true : inject(Router).createUrlTree([auth.paginaInicial()]);
};
