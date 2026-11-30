import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { AuthService } from '@core/services/auth/auth-service.service';
import { LOGISTICS_HOME } from './operator.guard';

export const adminGuard: CanActivateChildFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/auth/login']);
  }

  if (!authService.hasAdminAccess()) {
    return router.createUrlTree(['/']);
  }

  if (authService.isLogistics() && !state.url.startsWith(LOGISTICS_HOME)) {
    return router.createUrlTree([LOGISTICS_HOME]);
  }

  return true;
};
