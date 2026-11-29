import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '@/environments/environment';
import { AuthService } from './auth.service';

/**
 * Anexa o token Bearer nas chamadas à API e encerra a sessão quando o token expira (401).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const ehApi = req.url.startsWith(environment.apiUrl);
    const token = auth.token;

    const request = ehApi
        ? req.clone({
              setHeaders: {
                  Accept: 'application/json',
                  ...(token ? { Authorization: `Bearer ${token}` } : {})
              }
          })
        : req;

    return next(request).pipe(
        catchError((err: HttpErrorResponse) => {
            if (ehApi && err.status === 401 && token) {
                auth.limparSessao();
            }
            return throwError(() => err);
        })
    );
};
