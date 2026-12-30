export type AdminNavIcon =
  | 'analytics'
  | 'orders'
  | 'users'
  | 'payment-link'
  | 'checkout'
  | 'products'
  | 'top-products'
  | 'combo-offers'
  | 'brands'
  | 'categories'
  | 'cable-specs'
  | 'blogs'
  | 'sliders'
  | 'tasks'
  | 'store'
  | 'companies'
  | 'pickups'
  | 'invoices'
  | 'reports'
  | 'partners'
  | 'referrals'
  | 'alta'
  | 'api';

export interface AdminNavItem {
  label: string;
  route: string;
  icon: AdminNavIcon;
}

export interface AdminNavSection {
  title?: string;
  icon?: AdminNavIcon;
  items: AdminNavItem[];
}

export const ADMIN_NAV_SECTIONS: AdminNavSection[] = [
  {
    items: [
      { label: 'შეკვეთები', route: '/admin/orders', icon: 'orders' },
      { label: 'მომხმარებლები', route: '/admin/users', icon: 'users' },
      { label: 'ტასკები', route: '/admin/tasks', icon: 'tasks' },
    ],
  },
  {
    title: 'გაყიდვები',
    items: [
      { label: 'ანალიტიკა', route: '/admin/analytics', icon: 'analytics' },
      { label: 'გადახდის ბმული', route: '/admin/payment-link', icon: 'payment-link' },
      { label: 'ჩექაუთის სესიები', route: '/admin/checkout-sessions', icon: 'checkout' },
    ],
  },
  {
    title: 'კატალოგი',
    items: [
      { label: 'პროდუქტები', route: '/admin/products', icon: 'products' },
      { label: 'Alta', route: '/admin/alta', icon: 'alta' },
      { label: 'ტოპ პროდუქტები', route: '/admin/top-products', icon: 'top-products' },
      { label: 'კომბო შეთავაზებები', route: '/admin/combo-offers', icon: 'combo-offers' },
      { label: 'კატეგორიები', route: '/admin/categories', icon: 'categories' },
      { label: 'ბრენდები', route: '/admin/brands', icon: 'brands' },
      { label: 'კაბელის ტიპები', route: '/admin/cable-types', icon: 'cable-specs' },
    ],
  },
  {
    title: 'კორპორატიული კლიენტები',
    items: [
      { label: 'კომპანიები', route: '/admin/companies', icon: 'companies' },
      { label: 'გატანები', route: '/admin/pickups', icon: 'pickups' },
      { label: 'ინვოისები', route: '/admin/invoices', icon: 'invoices' },
      { label: 'ანგარიშგება', route: '/admin/company-reports', icon: 'reports' },
    ],
  },
  {
    title: 'დროფშიპინგი',
    items: [
      { label: 'პარტნიორები', route: '/admin/partners', icon: 'partners' },
      { label: 'პრომო კოდები', route: '/admin/referrals', icon: 'referrals' },
    ],
  },
  {
    title: 'კონტენტი',
    items: [
      { label: 'ბლოგი', route: '/admin/blogs', icon: 'blogs' },
      { label: 'სლაიდერები', route: '/admin/sliders', icon: 'sliders' },
    ],
  },
];

export const PARTNER_NAV_SECTIONS: AdminNavSection[] = [
  {
    items: [
      { label: 'პირადი ოთახი', route: '/partner/dashboard', icon: 'analytics' },
    ],
  },
  {
    title: 'პარტნიორობა',
    icon: 'partners',
    items: [
      { label: 'პროდუქტები', route: '/partner/catalog', icon: 'products' },
      { label: 'შეკვეთები', route: '/partner/orders', icon: 'orders' },
      { label: 'ანგარიშსწორება', route: '/partner/payouts', icon: 'invoices' },
      { label: 'API და ფიდი', route: '/partner/integration', icon: 'api' },
      { label: 'დოკუმენტაცია', route: '/partner/docs', icon: 'blogs' },
    ],
  },
  {
    title: 'Affiliate',
    icon: 'referrals',
    items: [
      { label: 'პრომო კოდი', route: '/partner/affiliate/code', icon: 'referrals' },
      { label: 'შეკვეთები', route: '/partner/affiliate/orders', icon: 'orders' },
      { label: 'ანგარიშსწორება', route: '/partner/affiliate/payouts', icon: 'invoices' },
    ],
  },
];

export const OPERATOR_ROUTES: ReadonlySet<string> = new Set(['/admin/orders', '/admin/payment-link']);
export const LOGISTICS_ROUTES: ReadonlySet<string> = new Set(['/admin/pickups']);
