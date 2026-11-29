import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '@/environments/environment';

export type Params = Record<string, string | number | boolean | null | undefined>;

/**
 * Cliente HTTP fino sobre a API. Remove parâmetros vazios e
 * oferece download de arquivos (PDFs) já com o nome vindo do servidor.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
    private http = inject(HttpClient);
    private base = environment.apiUrl;

    get<T>(path: string, params?: Params): Observable<T> {
        return this.http.get<T>(this.url(path), { params: this.params(params) });
    }

    post<T>(path: string, body: unknown = {}): Observable<T> {
        return this.http.post<T>(this.url(path), body);
    }

    put<T>(path: string, body: unknown): Observable<T> {
        return this.http.put<T>(this.url(path), body);
    }

    patch<T>(path: string, body: unknown = {}): Observable<T> {
        return this.http.patch<T>(this.url(path), body);
    }

    delete<T>(path: string): Observable<T> {
        return this.http.delete<T>(this.url(path));
    }

    /** Baixa um arquivo da API e dispara o "Salvar como" no navegador. */
    download(path: string, params?: Params, nomePadrao = 'arquivo.pdf'): Observable<void> {
        return this.http.get(this.url(path), { params: this.params(params), responseType: 'blob', observe: 'response' }).pipe(
            map((res: HttpResponse<Blob>) => {
                const nome = this.nomeArquivo(res.headers.get('Content-Disposition')) ?? nomePadrao;
                const url = URL.createObjectURL(res.body as Blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = nome;
                a.click();
                URL.revokeObjectURL(url);
            })
        );
    }

    private url(path: string): string {
        return `${this.base}/${path.replace(/^\//, '')}`;
    }

    private params(params?: Params): HttpParams {
        let httpParams = new HttpParams();
        Object.entries(params ?? {}).forEach(([k, v]) => {
            if (v !== null && v !== undefined && v !== '') {
                httpParams = httpParams.set(k, String(v));
            }
        });
        return httpParams;
    }

    private nomeArquivo(disposition: string | null): string | null {
        const match = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
        return match ? decodeURIComponent(match[1]) : null;
    }
}
