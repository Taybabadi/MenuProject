import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from './auth.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const csrfInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api')) {
    return next(req);
  }

  const withCreds = req.clone({ withCredentials: true });

  if (!MUTATING_METHODS.has(req.method.toUpperCase()) || req.url.startsWith('/api/auth/csrf')) {
    return next(withCreds);
  }

  const auth = inject(AuthService);
  return from(auth.getCsrfToken()).pipe(
    switchMap((token) =>
      next(
        withCreds.clone({
          setHeaders: {
            'X-CSRF-TOKEN': token
          }
        })
      )
    )
  );
};

