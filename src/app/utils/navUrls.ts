import { NavUrl } from '@core/interfaces/navbar.interface';

export const affiliateUrl = (isPartner: boolean): string =>
  isPartner ? '/partner/affiliate/code' : '/profile/referrals';

export const partnerUrl = (isAuthenticated: boolean, isPartner: boolean): string =>
  isAuthenticated && !isPartner ? '/contact' : '/partner/dashboard';

export const accountNavUrls = (isAuthenticated: boolean, isPartner: boolean): NavUrl[] => [
  { url: affiliateUrl(isPartner), name: 'Affiliate პროგრამა', icon: 'earn' },
  {
    url: partnerUrl(isAuthenticated, isPartner),
    name: 'B2B პარტნიორობა ვებ გვერდებისთვის',
    icon: 'partner',
  },
];

export const navUrls: NavUrl[] = [
  {
    url: 'where-to-buy',
    name: 'სად იყიდება ტენე',
    icon: 'store',
  },
  {
    url: '/',
    name: 'პროდუქცია',
    icon: 'products',
  },
  {
    url: 'bins',
    name: 'ურნები',
    icon: 'bins',
  },
  {
    url: 'coming-soon',
    name: 'ტენე ქულები',
    icon: 'coins',
  },
  {
    url: 'coming-soon',
    name: 'გადადნობა',
    icon: 'recycle',
  },
  {
    url: 'coming-soon',
    name: 'გამოიმუშავე თანხა',
    icon: 'earn',
  },
  {
    url: 'about',
    name: 'ჩვენს შესახებ',
    icon: 'about',
  },
  {
    url: 'blog',
    name: 'ბლოგი',
    icon: 'blog',
  },
  {
    url: 'contact',
    name: 'კონტაქტი',
    icon: 'contact',
  },
];
