import { CheckoutRequest } from '@core/interfaces/products.interface';

export type ReferralOrderState = 'earned' | 'pending' | 'void';

export interface ReferralBalance {
  order_count: number;
  earned: number;
  pending: number;
  paid: number;
  balance: number;
}

export interface ReferralProfileAccount extends ReferralBalance {
  code: string;
  iban: string | null;
  account_holder: string | null;
  is_active: boolean;
}

export interface ReferralProfile {
  is_enabled: boolean;
  discount_percent: string;
  reward_percent: string;
  account: ReferralProfileAccount | null;
}

export interface ReferralBankDetails {
  iban: string;
  account_holder: string;
}

export interface ReferralOrder {
  id: number;
  state: ReferralOrderState;
  reward: number;
  created_at: string;
}

export interface ReferralUserPayout {
  id: number;
  amount: number;
  iban: string;
  created_at: string;
}

export interface ReferralQuoteRequest {
  code: string;
  phone_number?: string;
  phone_verification_token?: string;
  items: CheckoutRequest['items'];
}

export interface ReferralQuote {
  code: string;
  discount_percent: string;
  discount: string;
}

export interface ReferralSettings {
  is_enabled: boolean;
  discount_percent: string;
  reward_percent: string;
  updated_at: string;
}

export interface ReferralSettingsRequest {
  is_enabled: boolean;
  discount_percent: number;
  reward_percent: number;
}

export interface ReferralOverview extends ReferralBalance {
  user_id: number;
  name: string;
  email: string;
  code: string;
  iban: string | null;
  account_holder: string | null;
  discount_percent: string | null;
  reward_percent: string | null;
  is_active: boolean;
  last_paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReferralSummary {
  total_count: number;
  due_count: number;
  paid_count: number;
  due_amount: number;
  pending_amount: number;
  paid_amount: number;
}

export type ReferralPayoutStatus = 'due' | 'paid';

export interface ReferralUpdateRequest {
  code: string;
  discount_percent: number | null;
  reward_percent: number | null;
  is_active: boolean;
}

export interface ReferralListParams {
  search?: string;
  status?: ReferralPayoutStatus;
  limit?: number;
  offset?: number;
}

export interface ReferralSearchResponse {
  referrals: ReferralOverview[];
  total: number;
  limit: number;
  offset: number;
}

export interface ReferralPayout extends ReferralUserPayout {
  referrer_id: number;
  account_holder: string;
  note: string | null;
  created_by_name: string | null;
}

export interface ReferralPayoutRequest {
  amount: number;
  note?: string;
}
