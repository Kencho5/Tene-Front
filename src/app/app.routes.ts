import { Routes } from '@angular/router';
import { adminGuard } from '@core/guards/admin.guard';
import { adminOnlyGuard, pickupsGuard } from '@core/guards/operator.guard';
import { MainLayoutComponent } from '@shared/layouts/main-layout/main-layout.component';
import { authGuard } from '@core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/products/products.component').then((m) => m.ProductsComponent),
      },
      {
        path: 'bins',
        loadComponent: () => import('./pages/bins/bins.component').then((m) => m.BinsComponent),
      },
      {
        path: 'cart',
        loadComponent: () => import('./pages/cart/cart.component').then((m) => m.CartComponent),
      },
      {
        path: 'checkout',
        loadComponent: () =>
          import('./pages/checkout/checkout.component').then((m) => m.CheckoutComponent),
      },
      {
        path: 'checkout/result',
        loadComponent: () =>
          import('./pages/checkout-result/checkout-result.component').then(
            (m) => m.CheckoutResultComponent,
          ),
      },
      {
        path: 'products',
        redirectTo: '',
        pathMatch: 'full',
      },
      {
        path: 'products/:slug/:product_id',
        loadComponent: () =>
          import('./pages/product/product.component').then((m) => m.ProductComponent),
      },
      {
        path: 'search',
        loadComponent: () =>
          import('./pages/search/search.component').then((m) => m.SearchComponent),
      },
      {
        path: 'category/:slug',
        loadComponent: () =>
          import('./pages/category/category.component').then((m) => m.CategoryComponent),
      },
      {
        path: 'brand/:slug',
        loadComponent: () => import('./pages/brand/brand.component').then((m) => m.BrandComponent),
      },
      {
        path: 'store/:city',
        loadComponent: () => import('./pages/store/store.component').then((m) => m.StoreComponent),
      },
      {
        path: '404',
        loadComponent: () =>
          import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent),
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./pages/contact/contact.component').then((m) => m.ContactComponent),
      },
      {
        path: 'where-to-buy',
        loadComponent: () =>
          import('./pages/where-to-buy/where-to-buy.component').then((m) => m.WhereToBuyComponent),
      },
      {
        path: 'about',
        loadComponent: () => import('./pages/about/about.component').then((m) => m.AboutComponent),
      },
      {
        path: 'blog',
        loadComponent: () => import('./pages/blog/blog.component').then((m) => m.BlogComponent),
      },
      {
        path: 'blog/:slug',
        loadComponent: () =>
          import('./pages/blog-post/blog-post.component').then((m) => m.BlogPostComponent),
      },
      {
        path: 'coming-soon',
        loadComponent: () =>
          import('./pages/coming-soon/coming-soon.component').then((m) => m.ComingSoonComponent),
      },
    ],
  },

  {
    path: 'auth',
    loadComponent: () =>
      import('./shared/layouts/auth-layout/auth-layout.component').then(
        (m) => m.AuthLayoutComponent,
      ),
    children: [
      {
        path: 'login',
        loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./pages/register/register.component').then((m) => m.RegisterComponent),
      },
    ],
  },

  {
    path: 'profile',
    loadComponent: () =>
      import('./shared/layouts/profile-layout/profile-layout.component').then(
        (m) => m.ProfileLayoutComponent,
      ),
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'orders',
        pathMatch: 'full',
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./pages/profile/orders/orders.component').then((m) => m.OrdersComponent),
      },
      {
        path: 'orders/:id',
        loadComponent: () =>
          import('./pages/profile/order-detail/order-detail.component').then(
            (m) => m.OrderDetailComponent,
          ),
      },
      {
        path: 'addresses',
        loadComponent: () =>
          import('./pages/profile/addresses/addresses.component').then((m) => m.AddressesComponent),
      },
      {
        path: 'phone-numbers',
        loadComponent: () =>
          import('./pages/profile/phone-numbers/phone-numbers.component').then(
            (m) => m.PhoneNumbersComponent,
          ),
      },
    ],
  },

  {
    path: 'admin',
    loadComponent: () =>
      import('./shared/layouts/admin-layout/admin-layout.component').then(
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
          import('./pages/admin/products/admin-products.component').then(
            (m) => m.AdminProductsComponent,
          ),
      },
      {
        path: 'top-products',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/top-products/admin-top-products.component').then(
            (m) => m.AdminTopProductsComponent,
          ),
      },
      {
        path: 'combo-offers',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/combo-offers/admin-combo-offers.component').then(
            (m) => m.AdminComboOffersComponent,
          ),
      },
      {
        path: 'products/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/product-form/admin-product-form.component').then(
            (m) => m.AdminProductFormComponent,
          ),
      },
      {
        path: 'products/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/product-form/admin-product-form.component').then(
            (m) => m.AdminProductFormComponent,
          ),
      },
      {
        path: 'users',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/users/admin-users.component').then((m) => m.AdminUsersComponent),
      },
      {
        path: 'users/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/user-form/admin-user-form.component').then(
            (m) => m.AdminUserFormComponent,
          ),
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./pages/admin/orders/admin-orders.component').then((m) => m.AdminOrdersComponent),
      },
      {
        path: 'orders/new',
        loadComponent: () =>
          import('./pages/admin/order-form/admin-order-form.component').then(
            (m) => m.AdminOrderFormComponent,
          ),
      },
      {
        path: 'orders/:id/edit',
        loadComponent: () =>
          import('./pages/admin/order-form/admin-order-form.component').then(
            (m) => m.AdminOrderFormComponent,
          ),
      },
      {
        path: 'payment-link',
        loadComponent: () =>
          import('./pages/admin/payment-link/admin-payment-link.component').then(
            (m) => m.AdminPaymentLinkComponent,
          ),
      },
      {
        path: 'checkout-sessions',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/checkout-sessions/admin-checkout-sessions.component').then(
            (m) => m.AdminCheckoutSessionsComponent,
          ),
      },
      {
        path: 'brands',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/brands/admin-brands.component').then((m) => m.AdminBrandsComponent),
      },
      {
        path: 'brands/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/brand-form/admin-brand-form.component').then(
            (m) => m.AdminBrandFormComponent,
          ),
      },
      {
        path: 'brands/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/brand-form/admin-brand-form.component').then(
            (m) => m.AdminBrandFormComponent,
          ),
      },
      {
        path: 'categories',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/categories/admin-categories.component').then(
            (m) => m.AdminCategoriesComponent,
          ),
      },
      {
        path: 'categories/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/category-form/admin-category-form.component').then(
            (m) => m.AdminCategoryFormComponent,
          ),
      },
      {
        path: 'categories/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/category-form/admin-category-form.component').then(
            (m) => m.AdminCategoryFormComponent,
          ),
      },
      {
        path: 'cable-types',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/cable-types/admin-cable-types.component').then(
            (m) => m.AdminCableTypesComponent,
          ),
      },
      {
        path: 'cable-types/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/cable-type-form/admin-cable-type-form.component').then(
            (m) => m.AdminCableTypeFormComponent,
          ),
      },
      {
        path: 'cable-types/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/cable-type-form/admin-cable-type-form.component').then(
            (m) => m.AdminCableTypeFormComponent,
          ),
      },
      {
        path: 'cable-types/:typeId/variants/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/cable-variant-form/admin-cable-variant-form.component').then(
            (m) => m.AdminCableVariantFormComponent,
          ),
      },
      {
        path: 'cable-types/:typeId/variants/:variantId/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/cable-variant-form/admin-cable-variant-form.component').then(
            (m) => m.AdminCableVariantFormComponent,
          ),
      },
      {
        path: 'blogs',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/blogs/admin-blogs.component').then((m) => m.AdminBlogsComponent),
      },
      {
        path: 'blogs/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/blog-form/admin-blog-form.component').then(
            (m) => m.AdminBlogFormComponent,
          ),
      },
      {
        path: 'blogs/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/blog-form/admin-blog-form.component').then(
            (m) => m.AdminBlogFormComponent,
          ),
      },
      {
        path: 'sliders',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/sliders/admin-sliders.component').then(
            (m) => m.AdminSlidersComponent,
          ),
      },
      {
        path: 'analytics',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/analytics/analytics.component').then((m) => m.AnalyticsComponent),
      },
      {
        path: 'tasks',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/tasks/admin-tasks.component').then((m) => m.AdminTasksComponent),
      },
      {
        path: 'companies',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/companies/admin-companies.component').then(
            (m) => m.AdminCompaniesComponent,
          ),
      },
      {
        path: 'companies/new',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/company-form/admin-company-form.component').then(
            (m) => m.AdminCompanyFormComponent,
          ),
      },
      {
        path: 'companies/:id/edit',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/company-form/admin-company-form.component').then(
            (m) => m.AdminCompanyFormComponent,
          ),
      },
      {
        path: 'companies/:id',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/company-detail/admin-company-detail.component').then(
            (m) => m.AdminCompanyDetailComponent,
          ),
      },
      {
        path: 'pickups',
        canActivate: [pickupsGuard],
        loadComponent: () =>
          import('./pages/admin/pickups/admin-pickups.component').then(
            (m) => m.AdminPickupsComponent,
          ),
      },
      {
        path: 'invoices',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/invoices/admin-invoices.component').then(
            (m) => m.AdminInvoicesComponent,
          ),
      },
      {
        path: 'company-reports',
        canActivate: [adminOnlyGuard],
        loadComponent: () =>
          import('./pages/admin/company-reports/admin-company-reports.component').then(
            (m) => m.AdminCompanyReportsComponent,
          ),
      },
    ],
  },

  { path: '**', redirectTo: '/404' },
];
