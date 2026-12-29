import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../environments/environment';
import { AuthService } from './auth.service';
import { versConnexion } from './garde-connexion';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = sessionStorage.getItem('token');
  const inscription = req.method === 'POST' && req.url.endsWith('/api/users');
  const login = req.url.endsWith('/api/auth/login');

  if (!token || !req.url.startsWith(environment.apiUrl) || inscription || login) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((e: unknown) => {
      // jeton expiré ou refusé : il faut se reconnecter
      if (e instanceof HttpErrorResponse && e.status === 401 && sessionStorage.getItem('token') === token) {
        auth.fermerSession();
        // les pages publiques restent ouvertes
        if (/^\/(pharmacien|fournisseur|administrateur|reservations|ordonnances|notifications)\b/.test(router.url)) {
          router.navigateByUrl(versConnexion(router, router.url));
        }
      }
      return throwError(() => e);
    }),
  );
};