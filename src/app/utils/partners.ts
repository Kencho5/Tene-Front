import { Order } from '@core/interfaces/products.interface';
import { environment } from '@environments/environment';
import { formatMoney } from '@utils/companies';

export function partnerApiBaseUrl(origin: string): string {
  const apiUrl = /^https?:\/\//.test(environment.apiUrl) ? environment.apiUrl : `${origin}${environment.apiUrl}`;
  return `${apiUrl}/partner-api`;
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  created: 'შექმნილი',
  approved: 'დადასტურებული',
  pending: 'მოლოდინში',
  processing: 'მუშავდება',
  declined: 'უარყოფილი',
  expired: 'ვადაგასული',
  prepared: 'მომზადებულია',
  shipped: 'გაგზავნილია',
  shipped_location: 'გაგზავნილია',
  shipped_location_same_day: 'გაგზავნილია',
  shipped_location_next_day: 'გაგზავნილია',
  shipped_location_rustavi_ponichala: 'გაგზავნილია',
  shipped_onway: 'გაგზავნილია',
  shipped_same_day: 'გაგზავნილია',
  shipped_one_hour: 'გაგზავნილია',
  delivered: 'ჩაბარებულია',
  sold_on_site: 'დასრულებულია',
  finance_cleared: 'დასრულებულია',
  refunded: 'თანხა დაბრუნებულია',
  partially_refunded: 'ნაწილობრივ დაბრუნებული',
  taken_out: 'გატანილია',
};

export const COMMISSION_EARNED_STATUSES: ReadonlySet<string> = new Set(['delivered', 'finance_cleared']);

export const COMMISSION_VOID_STATUSES: ReadonlySet<string> = new Set([
  'pending',
  'declined',
  'expired',
  'refunded',
  'partially_refunded',
]);

export const PARTNER_STATUS_FILTERS: ReadonlyArray<{ label: string; value: string }> = [
  { label: 'ყველა სტატუსი', value: '' },
  { label: 'დადასტურებული', value: 'approved,prepared' },
  {
    label: 'გაგზავნილია',
    value:
      'shipped,shipped_location,shipped_location_same_day,shipped_location_next_day,shipped_location_rustavi_ponichala,shipped_onway,shipped_same_day,shipped_one_hour',
  },
  { label: 'ჩაბარებულია', value: 'delivered,finance_cleared' },
  { label: 'გაუქმებული', value: 'declined,expired,refunded,partially_refunded' },
];

export type CommissionState = 'earned' | 'pending' | 'void';

export function commissionState(status: string): CommissionState {
  if (COMMISSION_EARNED_STATUSES.has(status)) return 'earned';
  if (COMMISSION_VOID_STATUSES.has(status)) return 'void';
  return 'pending';
}

export const COMMISSION_STATE_LABELS: Record<CommissionState, string> = {
  earned: 'დარიცხული',
  pending: 'მოლოდინში',
  void: 'გაუქმებული',
};

export function orderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS[status] ?? status;
}

export function orderStatusDot(status: string): string {
  switch (commissionState(status)) {
    case 'earned':
      return 'bg-success';
    case 'void':
      return 'bg-valencia-60';
    default:
      return status.startsWith('shipped') ? 'bg-info' : 'bg-platinum-30';
  }
}

export function formatTetri(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return formatMoney(value / 100);
}

export function orderCustomerName(order: Order): string {
  if (order.customer_type === 'company') return order.organization_name || '—';
  return `${order.customer_name ?? ''} ${order.customer_surname ?? ''}`.trim() || '—';
}
