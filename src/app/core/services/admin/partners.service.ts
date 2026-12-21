import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  PartnerApiKey,
  PartnerApiKeyCreated,
  PartnerListParams,
  PartnerOverview,
  PartnerPayout,
  PartnerPayoutRequest,
  PartnerProductDiscount,
  PartnerProductDiscountRequest,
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

  listProductDiscounts(id: number): Observable<PartnerProductDiscount[]> {
    return this.http.get<PartnerProductDiscount[]>(`/admin/partners/${id}/product-discounts`);
  }

  setProductDiscount(id: number, productId: string, payload: PartnerProductDiscountRequest): Observable<void> {
    return this.http.put<void>(
      `/admin/partners/${id}/product-discounts/${encodeURIComponent(productId)}`,
      payload,
    );
  }

  deleteProductDiscount(id: number, productId: string): Observable<void> {
    return this.http.delete<void>(
      `/admin/partners/${id}/product-discounts/${encodeURIComponent(productId)}`,
    );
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

  listApiKeys(id: number): Observable<PartnerApiKey[]> {
    return this.http.get<PartnerApiKey[]>(`/admin/partners/${id}/api-keys`);
  }

  createApiKey(id: number, name: string): Observable<PartnerApiKeyCreated> {
    return this.http.post<PartnerApiKeyCreated>(`/admin/partners/${id}/api-keys`, { name });
  }

  revokeApiKey(id: number, keyId: number): Observable<void> {
    return this.http.delete<void>(`/admin/partners/${id}/api-keys/${keyId}`);
  }
}
