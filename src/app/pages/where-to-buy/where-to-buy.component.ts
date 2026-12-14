import { Component, computed, DestroyRef, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { SharedModule } from '@shared/shared.module';
import { SeoService } from '@core/services/seo/seo.service';
import { SchemaService } from '@core/services/seo/schema.service';
import { SITE_ORIGIN } from '@utils/store-info';
import { retailers } from '@utils/retailers';import { Coordinates, StoreLocation } from '@core/interfaces/store-location.interface';
import { StoreLocationsService } from '@core/services/store-locations/store-locations.service';

const MIN_QUERY_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 300;
const RESULT_LIMIT = 50;
const STAGGER_MS = 35;
const MAX_STAGGER_MS = 280;
const GEOLOCATION_TIMEOUT_MS = 10000;

type LocationsParams = { kind: 'search'; q: string } | ({ kind: 'nearby' } & Coordinates);

@Component({
  selector: 'app-where-to-buy',
  imports: [SharedModule],
  templateUrl: './where-to-buy.component.html',
})
export class WhereToBuyComponent {
  private readonly storeLocationsService = inject(StoreLocationsService);
  private debounceTimer?: ReturnType<typeof setTimeout>;

  readonly retailers = retailers;  readonly skeletonRows = [1, 2, 3, 4];
  readonly searchQuery = signal('');
  readonly mapLoaded = signal(false);
  readonly coords = signal<Coordinates | null>(null);
  readonly isLocating = signal(false);
  readonly locationError = signal<string | null>(null);
  private readonly debouncedQuery = signal('');

  private readonly hasQuery = computed(
    () => this.debouncedQuery().trim().length >= MIN_QUERY_LENGTH,
  );

  readonly isNearbyMode = computed(() => !this.hasQuery() && this.coords() !== null);
  readonly isActive = computed(() => this.hasQuery() || this.coords() !== null);

  readonly locations = rxResource<StoreLocation[], LocationsParams | undefined>({
    defaultValue: [],
    params: () => {
      if (this.hasQuery()) {
        return { kind: 'search', q: this.debouncedQuery().trim() };
      }
      const coords = this.coords();
      return coords ? { kind: 'nearby', ...coords } : undefined;
    },
    stream: ({ params }) =>
      (params.kind === 'search'
        ? this.storeLocationsService.search(params.q)
        : this.storeLocationsService.nearby(params)
      ).pipe(catchError(() => of([] as StoreLocation[]))),
  });

  readonly isSearching = computed(() => this.locations.isLoading());

  readonly results = linkedSignal<{ loading: boolean; value: StoreLocation[] }, StoreLocation[]>({
    source: () => ({ loading: this.isSearching(), value: this.locations.value() }),
    computation: (source, previous) =>
      source.loading && previous ? previous.value : source.value,
  });

  readonly showSkeleton = computed(
    () => (this.isSearching() || this.isLocating()) && this.results().length === 0,
  );
  readonly isLimitReached = computed(
    () => !this.isNearbyMode() && this.results().length >= RESULT_LIMIT,
  );

  constructor() {
    inject(SchemaService).clearSchemas();
    inject(SeoService).setMetaTags({
      title: 'სად იყიდება ტენე: მაღაზიების მისამართები | Tene',
      description:
        'ტენეს კაბელები და დამტენები საქართველოში 2500 მაღაზიაში იყიდება. ჩაწერეთ მისამართი და ნახეთ, რომელია თქვენთან ახლოს.',
      url: `${SITE_ORIGIN}/where-to-buy`,
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.debounceTimer));
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    this.locationError.set(null);
    if (value.trim()) {
      this.coords.set(null);
    }
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.debouncedQuery.set(value), SEARCH_DEBOUNCE_MS);
  }

  clearSearch(): void {
    clearTimeout(this.debounceTimer);
    this.searchQuery.set('');
    this.debouncedQuery.set('');
    this.coords.set(null);
    this.locationError.set(null);
  }

  findNearMe(): void {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      this.locationError.set('თქვენი ბრაუზერი მდებარეობის დადგენას არ უჭერს მხარს');
      return;
    }

    clearTimeout(this.debounceTimer);
    this.searchQuery.set('');
    this.debouncedQuery.set('');
    this.locationError.set(null);
    this.isLocating.set(true);

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.isLocating.set(false);
        this.coords.set({ lat: coords.latitude, lng: coords.longitude });
      },
      (error) => {
        this.isLocating.set(false);
        this.locationError.set(
          error.code === error.PERMISSION_DENIED
            ? 'მდებარეობაზე წვდომა უარყოფილია. ჩართეთ ის ბრაუზერის პარამეტრებში'
            : 'მდებარეობის დადგენა ვერ მოხერხდა, სცადეთ თავიდან',
        );
      },
      { enableHighAccuracy: true, timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: 60000 },
    );
  }

  staggerDelay(index: number): number {
    return Math.min(index * STAGGER_MS, MAX_STAGGER_MS);
  }

  formatDistance(km: number): string {
    return km < 1 ? `${Math.round(km * 1000)} მ` : `${km.toFixed(km < 10 ? 1 : 0)} კმ`;
  }

  mapUrl(location: StoreLocation): string {
    return `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
  }
}
