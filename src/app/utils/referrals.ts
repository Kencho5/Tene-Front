import { ReferralOrderState } from '@core/interfaces/referral.interface';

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
