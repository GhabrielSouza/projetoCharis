import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, shareReplay, tap } from 'rxjs';
import { environment } from '@/environments/environment';
import { Mensagem, Perfil, User } from '@/app/core/models';

const TOKEN_KEY = 'charis.token';
const USER_KEY = 'charis.user';

interface LoginResponse {
    token: string;
    user: User;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private http = inject(HttpClient);
    private router = inject(Router);
    private url = `${environment.apiUrl}/auth`;

    private _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
    private _user = signal<User | null>(this.lerUsuario());

    readonly user = this._user.asReadonly();
    readonly isLoggedIn = computed(() => !!this._token());

    get token(): string | null {
        return this._token();
    }

    /** Admin tem acesso a tudo; os demais, apenas aos perfis listados. */
    temPerfil(...perfis: Perfil[]): boolean {
        const u = this._user();
        return !!u && (u.perfil === 'admin' || perfis.includes(u.perfil));
    }

    /** Primeira tela de cada perfil (o tesoureiro não usa o dashboard geral). */
    paginaInicial(): string {
        switch (this._user()?.perfil) {
            case 'admin':
            case 'secretario':
                return '/';
            case 'tesoureiro':
                return '/financeiro';
            default:
                // Perfil desconhecido (ex.: sessão salva antes dos perfis existirem): rota sem guarda de perfil,
                // para nunca cair em loop de redirecionamento.
                return '/perfil';
        }
    }

    private sincronizado$: Observable<User> | null = null;

    /**
     * Busca o usuário no servidor uma única vez por carregamento da aplicação
     * (o perfil pode ter mudado desde o último login). Os guards esperam por isso.
     */
    sincronizarUsuario(): Observable<User> {
        this.sincronizado$ ??= this.atualizarUsuario().pipe(shareReplay(1));
        return this.sincronizado$;
    }

    /** Recarrega o usuário do servidor (perfil pode ter mudado desde o último login). */
    atualizarUsuario(): Observable<User> {
        return this.http.get<User>(`${this.url}/me`).pipe(tap((u) => this.setUser(u)));
    }

    login(email: string, password: string): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(`${this.url}/login`, { email, password }).pipe(
            tap(({ token, user }) => {
                localStorage.setItem(TOKEN_KEY, token);
                this._token.set(token);
                this.setUser(user);
            })
        );
    }

    logout(): void {
        if (this._token()) {
            // Revoga o token no servidor; a sessão local é limpa de qualquer forma.
            this.http.post(`${this.url}/logout`, {}).subscribe({ error: () => undefined });
        }
        this.limparSessao();
    }

    /** Limpa a sessão local sem chamar a API (ex.: token expirado / 401). */
    limparSessao(): void {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        this._token.set(null);
        this._user.set(null);
        this.sincronizado$ = null;
        this.router.navigate(['/auth/login']);
    }

    atualizarPerfil(dados: Pick<User, 'name' | 'email'>): Observable<{ message: string; user: User }> {
        return this.http.put<{ message: string; user: User }>(`${this.url}/me`, dados).pipe(tap(({ user }) => this.setUser(user)));
    }

    alterarSenha(dados: { current_password: string; password: string; password_confirmation: string }): Observable<Mensagem> {
        return this.http.put<Mensagem>(`${this.url}/me/password`, dados);
    }

    private setUser(user: User): void {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        this._user.set(user);
    }

    private lerUsuario(): User | null {
        try {
            const raw = localStorage.getItem(USER_KEY);
            return raw ? (JSON.parse(raw) as User) : null;
        } catch {
            return null;
        }
    }
}
