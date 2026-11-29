import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Mensagem } from '@/app/core/models';
import { ApiService, Params } from './api.service';

/**
 * Base para recursos REST padrão (index/show/store/update/destroy).
 */
export abstract class CrudService<T extends { id: number }> {
    protected api = inject(ApiService);
    protected abstract readonly recurso: string;

    listar(params?: Params): Observable<T[]> {
        return this.api.get<T[]>(this.recurso, params);
    }

    buscar(id: number): Observable<T> {
        return this.api.get<T>(`${this.recurso}/${id}`);
    }

    salvar(dados: Partial<T>, id?: number | null): Observable<T> {
        return id ? this.api.put<T>(`${this.recurso}/${id}`, dados) : this.api.post<T>(this.recurso, dados);
    }

    excluir(id: number): Observable<Mensagem> {
        return this.api.delete<Mensagem>(`${this.recurso}/${id}`);
    }
}
