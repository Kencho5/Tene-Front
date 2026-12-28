import { Overlay } from '@angular/cdk/overlay';
import { Routes } from '@angular/router';
import { provideSpartanHlm } from '@spartan-ng/helm/utils';
import { adminGuard } from '@core/guards/admin.guard';
import { adminOnlyGuard, pickupsGuard } from '@core/guards/operator.guard';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    providers: [Overlay, provideSpartanHlm()],
    loadComponent: () =>
      import('../../shared/layouts/admin-layout/admin-layout.component').then(
        (m) => m.AdminLayoutComponent,
      ),
    canActivateChild: [adminGuard],
    children: [
      {
        path: '',
        redirectTo: 'orders',
        pathMatch: 'full',
      },
      {
        path: 'products',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./products/admin-products.component').then((m) => m.AdminProductsComponent),
      },
      {
        path: 'alta',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./alta/admin-alta.component').then((m) => m.AdminAltaComponent),
      },
      {
        path: 'top-products',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./top-products/admin-top-products.component').then(
            (m) => m.AdminTopProductsComponent,
          ),
      },
      {
        path: 'combo-offers',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./combo-offers/admin-combo-offers.component').then(
            (m) => m.AdminComboOffersComponent,
          ),
      },
      {
        path: 'products/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./product-form/admin-product-form.component').then(
            (m) => m.AdminProductFormComponent,
          ),
      },
      {
        path: 'products/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./product-form/admin-product-form.component').then(
            (m) => m.AdminProductFormComponent,
          ),
      },
      {
        path: 'users',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./users/admin-users.component').then((m) => m.AdminUsersComponent),
      },
      {
        path: 'users/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./user-form/admin-user-form.component').then((m) => m.AdminUserFormComponent),
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./orders/admin-orders.component').then((m) => m.AdminOrdersComponent),
      },
      {
        path: 'orders/new',
        loadComponent: () =>
          import('./order-form/admin-order-form.component').then((m) => m.AdminOrderFormComponent),
      },
      {
        path: 'orders/:id/edit',
        loadComponent: () =>
          import('./order-form/admin-order-form.component').then((m) => m.AdminOrderFormComponent),
      },
      {
        path: 'payment-link',
        loadComponent: () =>
          import('./payment-link/admin-payment-link.component').then(
            (m) => m.AdminPaymentLinkComponent,
          ),
      },
      {
        path: 'checkout-sessions',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./checkout-sessions/admin-checkout-sessions.component').then(
            (m) => m.AdminCheckoutSessionsComponent,
          ),
      },
      {
        path: 'brands',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./brands/admin-brands.component').then((m) => m.AdminBrandsComponent),
      },
      {
        path: 'brands/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./brand-form/admin-brand-form.component').then((m) => m.AdminBrandFormComponent),
      },
      {
        path: 'brands/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./brand-form/admin-brand-form.component').then((m) => m.AdminBrandFormComponent),
      },
      {
        path: 'categories',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./categories/admin-categories.component').then(
            (m) => m.AdminCategoriesComponent,
          ),
      },
      {
        path: 'categories/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./category-form/admin-category-form.component').then(
            (m) => m.AdminCategoryFormComponent,
          ),
      },
      {
        path: 'categories/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./category-form/admin-category-form.component').then(
            (m) => m.AdminCategoryFormComponent,
          ),
      },
      {
        path: 'cable-types',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./cable-types/admin-cable-types.component').then(
            (m) => m.AdminCableTypesComponent,
          ),
      },
      {
        path: 'cable-types/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./cable-type-form/admin-cable-type-form.component').then(
            (m) => m.AdminCableTypeFormComponent,
          ),
      },
      {
        path: 'cable-types/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./cable-type-form/admin-cable-type-form.component').then(
            (m) => m.AdminCableTypeFormComponent,
          ),
      },
      {
        path: 'cable-types/:typeId/variants/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./cable-variant-form/admin-cable-variant-form.component').then(
            (m) => m.AdminCableVariantFormComponent,
          ),
      },
      {
        path: 'cable-types/:typeId/variants/:variantId/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./cable-variant-form/admin-cable-variant-form.component').then(
            (m) => m.AdminCableVariantFormComponent,
          ),
      },
      {
        path: 'blogs',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./blogs/admin-blogs.component').then((m) => m.AdminBlogsComponent),
      },
      {
        path: 'blogs/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./blog-form/admin-blog-form.component').then((m) => m.AdminBlogFormComponent),
      },
      {
        path: 'blogs/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./blog-form/admin-blog-form.component').then((m) => m.AdminBlogFormComponent),
      },
      {
        path: 'sliders',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./sliders/admin-sliders.component').then((m) => m.AdminSlidersComponent),
      },
      {
        path: 'analytics',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./analytics/analytics.component').then((m) => m.AnalyticsComponent),
      },
      {
        path: 'tasks',
        canActivate: [adminOnlyGuard],
        loadComponent: () => import('./tasks/admin-tasks.component').then((m) => m.AdminTasksComponent),
      },
      {
        path: 'companies',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./companies/admin-companies.component').then((m) => m.AdminCompaniesComponent),
      },
      {
        path: 'companies/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./company-form/admin-company-form.component').then(
            (m) => m.AdminCompanyFormComponent,
          ),
      },
      {
        path: 'companies/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./company-form/admin-company-form.component').then(
            (m) => m.AdminCompanyFormComponent,
          ),
      },
      {
        path: 'companies/:id',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./company-detail/admin-company-detail.component').then(
            (m) => m.AdminCompanyDetailComponent,
          ),
      },
      {
        path: 'referrals',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./referrals/admin-referrals.component').then((m) => m.AdminReferralsComponent),
      },
      {
        path: 'referrals/:id',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./referral-detail/admin-referral-detail.component').then(
            (m) => m.AdminReferralDetailComponent,
          ),
      },
      {
        path: 'partners',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./partners/admin-partners.component').then((m) => m.AdminPartnersComponent),
      },
      {
        path: 'partners/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./partner-form/admin-partner-form.component').then(
            (m) => m.AdminPartnerFormComponent,
          ),
      },
      {
        path: 'partners/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./partner-form/admin-partner-form.component').then(
            (m) => m.AdminPartnerFormComponent,
          ),
      },
      {
        path: 'partners/:id',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./partner-detail/admin-partner-detail.component').then(
            (m) => m.AdminPartnerDetailComponent,
          ),
      },
      {
        path: 'pickups',
        canActivate: [pickupsGuard],
        loadComponent: () =>
          import('./pickups/admin-pickups.component').then((m) => m.AdminPickupsComponent),
      },
      {
        path: 'invoices',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./invoices/admin-invoices.component').then((m) => m.AdminInvoicesComponent),
      },
      {
        path: 'company-reports',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./company-reports/admin-company-reports.component').then(
            (m) => m.AdminCompanyReportsComponent,
          ),
      },
    ],
  },
];
