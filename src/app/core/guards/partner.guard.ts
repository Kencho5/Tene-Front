import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@core/services/auth/auth-service.service';
import { CartService } from '@core/services/products/cart.service';
import { PartnerDraftService } from '@core/services/partner/partner-draft.service';

export const PARTNER_HOME = '/partner';
export const PARTNER_NEW_ORDER = '/partner/orders/new';

export const partnerGuard: CanActivateChildFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/auth/login']);
  }

  const allowed = authService.isPartner() || (route.data['allowAdmin'] === true && authService.isAdmin());
  return allowed ? true : router.createUrlTree(['/']);
};

export const partnerCheckoutRedirectGuard: CanActivateFn = () => {
  const authService = inject(AuthService);

  if (!authService.isPartner()) {
    return true;
  }

  const cart = inject(CartService);
  inject(PartnerDraftService).importCart(cart.items());
  cart.clearCart();

  return inject(Router).createUrlTree([PARTNER_NEW_ORDER]);
};
