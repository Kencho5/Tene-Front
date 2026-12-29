import { Routes } from '@angular/router';
import { MainLayoutComponent } from '@shared/layouts/main-layout/main-layout.component';
import { authGuard } from '@core/guards/auth.guard';
import { partnerCheckoutRedirectGuard } from '@core/guards/partner.guard';

export const routes: Routes = [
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
      {
        path: 'referrals',
        loadComponent: () =>
          import('./pages/profile/referrals/referrals.component').then((m) => m.ReferralsComponent),
      },
    ],
  },

  {
    path: 'admin',
    loadChildren: () => import('./pages/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  {
    path: 'partner',
    loadChildren: () => import('./pages/partner/partner.routes').then((m) => m.PARTNER_ROUTES),
  },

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
        canActivate: [partnerCheckoutRedirectGuard],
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
        redirectTo: '/:slug',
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
        path: 'delivery',
        loadComponent: () =>
          import('./pages/delivery/delivery.component').then((m) => m.DeliveryComponent),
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
      {
        path: ':category_slug',
        loadComponent: () =>
          import('./pages/search/search.component').then((m) => m.SearchComponent),
      },
    ],
  },

  { path: '**', redirectTo: '/404' },
];
