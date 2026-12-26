import { ReferralOrderState, ReferralOverview } from '@core/interfaces/referral.interface';
import { BADGE_AMBER, BADGE_GRAY, BADGE_GREEN, BADGE_RED } from '@utils/companies';

export type ReferralPayoutState = 'due' | 'missing_details' | 'paid' | 'empty';

export const REFERRAL_PAYOUT_LABELS: Record<ReferralPayoutState, string> = {
  due: 'გასაცემი',
  missing_details: 'რეკვიზიტები აკლია',
  paid: 'გადახდილი',
  empty: 'ბალანსი არ აქვს',
};

export const REFERRAL_PAYOUT_BADGE: Record<ReferralPayoutState, string> = {
  due: BADGE_AMBER,
  missing_details: BADGE_RED,
  paid: BADGE_GREEN,
  empty: BADGE_GRAY,
};

export function referralPayoutState(referral: ReferralOverview): ReferralPayoutState {
  if (referral.balance > 0) return referral.iban && referral.account_holder ? 'due' : 'missing_details';
  return referral.paid > 0 ? 'paid' : 'empty';
}

export const REFERRAL_STATE_LABELS: Record<ReferralOrderState, string> = {
  earned: 'დარიცხული',
  pending: 'მოლოდინში',
  void: 'გაუქმებული',
};

export const REFERRAL_STATE_DOTS: Record<ReferralOrderState, string> = {
  earned: 'bg-success',
  pending: 'bg-platinum-30',
  void: 'bg-valencia-60',
};

export function parsePercent(value: string): number | null {
  const raw = value.replace(',', '.').trim();
  const percent = Number(raw);
  return raw !== '' && Number.isFinite(percent) && percent >= 0 && percent < 100 ? percent : null;
}
