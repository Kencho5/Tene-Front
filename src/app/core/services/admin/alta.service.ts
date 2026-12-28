import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AltaPricingRequest,
  AltaProduct,
  AltaSettings,
  AltaStatus,
} from '@core/interfaces/admin/alta.interface';

@Injectable({
  providedIn: 'root',
})
export class AltaService {
  private readonly http = inject(HttpClient);

  getStatus(): Observable<AltaStatus> {
    return this.http.get<AltaStatus>('/admin/alta');
  }

  updateSettings(payload: AltaSettings): Observable<AltaStatus> {
    return this.http.put<AltaStatus>('/admin/alta/settings', payload);
  }

  startSync(): Observable<void> {
    return this.http.post<void>('/admin/alta/sync', {});
  }

  listProducts(): Observable<AltaProduct[]> {
    return this.http.get<AltaProduct[]>('/admin/alta/products');
  }

  updatePricing(productId: string, payload: AltaPricingRequest): Observable<AltaProduct> {
    return this.http.put<AltaProduct>(`/admin/alta/products/${productId}`, payload);
  }
}
