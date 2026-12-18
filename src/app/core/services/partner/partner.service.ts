import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import {
  PartnerApiKey,
  PartnerApiKeyCreated,
  PartnerCreateOrderResponse,
  PartnerOrderParams,
  PartnerOrderRequest,
  PartnerOrderSearchResponse,
  PartnerOverview,
  PartnerPayout,
  PartnerQuoteRequest,
  PartnerQuoteResponse,
} from '@core/interfaces/partner.interface';
import { Order } from '@core/interfaces/products.interface';
import { AuthService } from '@core/services/auth/auth-service.service';

export function toHttpParams(params: object): HttpParams {
  let httpParams = new HttpParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      httpParams = httpParams.set(key, String(value));
    }
  }
  return httpParams;
}

export function partnerPrice(retailPrice: number, discountPercent: number): number {
  return Math.round(retailPrice * (100 - discountPercent)) / 100;
}

@Injectable({
  providedIn: 'root',
})
export class PartnerService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  readonly profileResource = rxResource({
    params: () => (this.authService.isPartner() ? this.authService.user()?.user_id : undefined),
    stream: () => this.getProfile(),
  });

  readonly profile = computed(() =>
    this.profileResource.hasValue() ? this.profileResource.value() : null,
  );

  readonly discountPercent = computed(() => Number(this.profile()?.discount_percent ?? 0));

  getProfile(): Observable<PartnerOverview> {
    return this.http.get<PartnerOverview>('/partner/me');
  }

  quote(payload: PartnerQuoteRequest): Observable<PartnerQuoteResponse> {
    return this.http.post<PartnerQuoteResponse>('/partner/quote', payload);
  }

  createOrder(payload: PartnerOrderRequest): Observable<PartnerCreateOrderResponse> {
    return this.http.post<PartnerCreateOrderResponse>('/partner/orders', payload);
  }

  listOrders(params: PartnerOrderParams = {}): Observable<PartnerOrderSearchResponse> {
    return this.http.get<PartnerOrderSearchResponse>('/partner/orders', {
      params: toHttpParams(params),
    });
  }

  getOrder(orderId: string): Observable<Order> {
    return this.http.get<Order>(`/partner/orders/${encodeURIComponent(orderId)}`);
  }

  listPayouts(): Observable<PartnerPayout[]> {
    return this.http.get<PartnerPayout[]>('/partner/payouts');
  }

  listApiKeys(): Observable<PartnerApiKey[]> {
    return this.http.get<PartnerApiKey[]>('/partner/api-keys');
  }

  createApiKey(name: string): Observable<PartnerApiKeyCreated> {
    return this.http.post<PartnerApiKeyCreated>('/partner/api-keys', { name });
  }

  revokeApiKey(keyId: number): Observable<void> {
    return this.http.delete<void>(`/partner/api-keys/${keyId}`);
  }
}
