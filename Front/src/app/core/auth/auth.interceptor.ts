import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE } from '../api.config';
import { AuthService } from './auth.service';

// Envia o Bearer token em todas as chamadas à API e trata token recusado.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!req.url.startsWith(API_BASE)) return next(req);

  const token = auth.obterToken();
  const comToken = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(comToken).pipe(
    catchError((erro) => {
      // 401 no login é só senha errada, não sessão expirada.
      if (erro.status === 401 && !req.url.endsWith('/api/v1/auth/login')) {
        auth.limpar();
        router.navigateByUrl('/login');
      }
      return throwError(() => erro);
    }),
  );
};
