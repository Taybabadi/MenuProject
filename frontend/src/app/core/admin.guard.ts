import { inject } from '@angular/core';
import { CanActivateFn, CanDeactivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return true;
  }

  const ok = await auth.checkSession();
  if (ok) {
    return true;
  }

  return router.createUrlTree(['/admin/login']);
};

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) => {
  if (component && typeof component.hasUnsavedChanges === 'function' && component.hasUnsavedChanges()) {
    return window.confirm('لديك تغييرات غير محفوظة. هل تريد المغادرة دون حفظ؟');
  }
  return true;
};

