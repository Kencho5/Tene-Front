import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ReferralBankDetails,
  ReferralOrder,
  ReferralProfile,
  ReferralQuote,
  ReferralQuoteRequest,
  ReferralUserPayout,
} from '@core/interfaces/referral.interface';

@Injectable({
  providedIn: 'root',
})
export class ReferralService {
  private readonly http = inject(HttpClient);

  getProgram(): Observable<{ is_enabled: boolean }> {
    return this.http.get<{ is_enabled: boolean }>('/referral/program');
  }

  quote(payload: ReferralQuoteRequest): Observable<ReferralQuote> {
    return this.http.post<ReferralQuote>('/referral/quote', payload);
  }

  getProfile(): Observable<ReferralProfile> {
    return this.http.get<ReferralProfile>('/referral');
  }

  createLink(): Observable<ReferralProfile> {
    return this.http.post<ReferralProfile>('/referral', {});
  }

  saveBankDetails(payload: ReferralBankDetails): Observable<ReferralProfile> {
    return this.http.put<ReferralProfile>('/referral/bank-details', payload);
  }

  listOrders(): Observable<ReferralOrder[]> {
    return this.http.get<ReferralOrder[]>('/referral/orders');
  }

  listPayouts(): Observable<ReferralUserPayout[]> {
    return this.http.get<ReferralUserPayout[]>('/referral/payouts');
  }
}
