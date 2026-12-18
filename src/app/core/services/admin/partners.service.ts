import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  PartnerListParams,
  PartnerOverview,
  PartnerPayout,
  PartnerPayoutRequest,
  PartnerRequest,
  PartnerSearchResponse,
} from '@core/interfaces/partner.interface';
import { toHttpParams } from '@core/services/partner/partner.service';

@Injectable({
  providedIn: 'root',
})
export class PartnersAdminService {
  private readonly http = inject(HttpClient);

  listPartners(params: PartnerListParams = {}): Observable<PartnerSearchResponse> {
    return this.http.get<PartnerSearchResponse>('/admin/partners', { params: toHttpParams(params) });
  }

  getPartner(id: number): Observable<PartnerOverview> {
    return this.http.get<PartnerOverview>(`/admin/partners/${id}`);
  }

  createPartner(payload: PartnerRequest): Observable<PartnerOverview> {
    return this.http.post<PartnerOverview>('/admin/partners', payload);
  }

  updatePartner(id: number, payload: PartnerRequest): Observable<PartnerOverview> {
    return this.http.put<PartnerOverview>(`/admin/partners/${id}`, payload);
  }

  listPayouts(id: number): Observable<PartnerPayout[]> {
    return this.http.get<PartnerPayout[]>(`/admin/partners/${id}/payouts`);
  }

  createPayout(id: number, payload: PartnerPayoutRequest): Observable<PartnerPayout> {
    return this.http.post<PartnerPayout>(`/admin/partners/${id}/payouts`, payload);
  }

  deletePayout(id: number, payoutId: number): Observable<void> {
    return this.http.delete<void>(`/admin/partners/${id}/payouts/${payoutId}`);
  }
}
