import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Coordinates, StoreLocation } from '@core/interfaces/store-location.interface';

@Injectable({
  providedIn: 'root',
})
export class StoreLocationsService {
  private readonly http = inject(HttpClient);

  search(q: string): Observable<StoreLocation[]> {
    return this.http.get<StoreLocation[]>('/store-locations', { params: { q } });
  }

  nearby({ lat, lng }: Coordinates): Observable<StoreLocation[]> {
    return this.http.get<StoreLocation[]>('/store-locations/nearby', { params: { lat, lng } });
  }
}
