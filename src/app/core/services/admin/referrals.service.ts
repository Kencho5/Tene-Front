import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ReferralListParams,
  ReferralOrder,
  ReferralOverview,
  ReferralPayout,
  ReferralPayoutRequest,
  ReferralSearchResponse,
  ReferralSettings,
  ReferralSettingsRequest,
  ReferralSummary,
  ReferralUpdateRequest,
} from '@core/interfaces/referral.interface';
import { toHttpParams } from '@core/services/partner/partner.service';

@Injectable({
  providedIn: 'root',
})
export class ReferralsAdminService {
  private readonly http = inject(HttpClient);

  getSettings(): Observable<ReferralSettings> {
    return this.http.get<ReferralSettings>('/admin/referrals/settings');
  }

  updateSettings(payload: ReferralSettingsRequest): Observable<ReferralSettings> {
    return this.http.put<ReferralSettings>('/admin/referrals/settings', payload);
  }

  listReferrals(params: ReferralListParams = {}): Observable<ReferralSearchResponse> {
    return this.http.get<ReferralSearchResponse>('/admin/referrals', { params: toHttpParams(params) });
  }

  getSummary(): Observable<ReferralSummary> {
    return this.http.get<ReferralSummary>('/admin/referrals/summary');
  }

  createReferral(userId: number): Observable<ReferralOverview> {
    return this.http.post<ReferralOverview>('/admin/referrals', { user_id: userId });
  }

  getReferral(id: number): Observable<ReferralOverview> {
    return this.http.get<ReferralOverview>(`/admin/referrals/${id}`);
  }

  updateReferral(id: number, payload: ReferralUpdateRequest): Observable<ReferralOverview> {
    return this.http.put<ReferralOverview>(`/admin/referrals/${id}`, payload);
  }

  deleteReferral(id: number): Observable<void> {
    return this.http.delete<void>(`/admin/referrals/${id}`);
  }

  listOrders(id: number): Observable<ReferralOrder[]> {
    return this.http.get<ReferralOrder[]>(`/admin/referrals/${id}/orders`);
  }

  listPayouts(id: number): Observable<ReferralPayout[]> {
    return this.http.get<ReferralPayout[]>(`/admin/referrals/${id}/payouts`);
  }

  createPayout(id: number, payload: ReferralPayoutRequest): Observable<ReferralPayout> {
    return this.http.post<ReferralPayout>(`/admin/referrals/${id}/payouts`, payload);
  }

  deletePayout(id: number, payoutId: number): Observable<void> {
    return this.http.delete<void>(`/admin/referrals/${id}/payouts/${payoutId}`);
  }
}
