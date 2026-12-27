import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Session } from './session';

/** Añade el JWT a las peticiones de la API y cierra la sesión si ya no vale. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const router = inject(Router);
  const token = session.token();
  if (!token || !request.url.startsWith('/api/')) return next(request);

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: unknown) => {
      // Si entretanto se abrió otra sala, este 401 es de la sesión anterior.
      if (error instanceof HttpErrorResponse && error.status === 401 && session.token() === token) {
        session.close();
        void router.navigateByUrl('/');
      }
      return throwError(() => error);
    }),
  );
};
