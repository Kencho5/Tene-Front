import { Overlay } from '@angular/cdk/overlay';
import { Routes } from '@angular/router';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';
import { partnerGuard } from '@core/guards/partner.guard';

export const PARTNER_ROUTES: Routes = [
  {
    path: '',
    providers: [Overlay, provideSpartanHlm()],
    loadComponent: () =>
      import('../../shared/layouts/admin-layout/admin-layout.component').then(
        (m) => m.AdminLayoutComponent,
      ),
    canActivateChild: [partnerGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./dashboard/partner-dashboard.component').then(
            (m) => m.PartnerDashboardComponent,
          ),
      },
      {
        path: 'catalog',
        loadComponent: () =>
          import('./catalog/partner-catalog.component').then((m) => m.PartnerCatalogComponent),
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./orders/partner-orders.component').then((m) => m.PartnerOrdersComponent),
      },
      {
        path: 'orders/new',
        loadComponent: () =>
          import('./order-form/partner-order-form.component').then(
            (m) => m.PartnerOrderFormComponent,
          ),
      },
      {
        path: 'orders/:orderId',
        loadComponent: () =>
          import('./order-detail/partner-order-detail.component').then(
            (m) => m.PartnerOrderDetailComponent,
          ),
      },
      {
        path: 'payouts',
        loadComponent: () =>
          import('./payouts/partner-payouts.component').then((m) => m.PartnerPayoutsComponent),
      },
      {
        path: 'affiliate',
        redirectTo: 'affiliate/code',
        pathMatch: 'full',
      },
      {
        path: 'affiliate/code',
        data: { view: 'code' },
        loadComponent: () =>
          import('../profile/referrals/referrals.component').then((m) => m.ReferralsComponent),
      },
      {
        path: 'affiliate/orders',
        data: { view: 'orders' },
        loadComponent: () =>
          import('../profile/referrals/referrals.component').then((m) => m.ReferralsComponent),
      },
      {
        path: 'affiliate/payouts',
        data: { view: 'payouts' },
        loadComponent: () =>
          import('../profile/referrals/referrals.component').then((m) => m.ReferralsComponent),
      },
      {
        path: 'integration',
        loadComponent: () =>
          import('./integration/partner-integration.component').then(
            (m) => m.PartnerIntegrationComponent,
          ),
      },
      {
        path: 'docs',
        data: { allowAdmin: true },
        loadComponent: () =>
          import('./docs/partner-docs.component').then((m) => m.PartnerDocsComponent),
      },
    ],
  },
];
