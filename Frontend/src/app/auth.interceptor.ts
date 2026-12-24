import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = sessionStorage.getItem('token');
  const inscription = req.method === 'POST' && req.url.endsWith('/api/users');
  const login = req.url.endsWith('/api/auth/login');

  if (token && req.url.startsWith(environment.apiUrl) && !inscription && !login) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};