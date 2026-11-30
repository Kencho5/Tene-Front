import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@core/services/auth/auth-service.service';

export const LOGISTICS_HOME = '/admin/pickups';

export const adminOnlyGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAdmin()) {
    return true;
  }

  return router.createUrlTree([authService.isLogistics() ? LOGISTICS_HOME : '/admin/orders']);
};

export const pickupsGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAdmin() || authService.isLogistics()) {
    return true;
  }

  return router.createUrlTree(['/admin/orders']);
};
