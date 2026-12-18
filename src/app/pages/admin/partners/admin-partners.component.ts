import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { PartnerOverview } from '@core/interfaces/partner.interface';
import { PartnersAdminService } from '@core/services/admin/partners.service';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { formatTetri } from '@utils/partners';

const DEFAULT_LIMIT = 20;

@Component({
  selector: 'app-admin-partners',
  imports: [
    RouterLink,
    DecimalPipe,
    PaginationComponent,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmTableImports,
  ],
  templateUrl: './admin-partners.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminPartnersComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly partnersService = inject(PartnersAdminService);
  private debounceTimer?: number;

  readonly formatTetri = formatTetri;
  readonly toNumber = Number;
  readonly activeOptions = [
    { label: 'ყველა', value: '' },
    { label: 'აქტიური', value: 'true' },
    { label: 'შეჩერებული', value: 'false' },
  ];
  readonly activeToString = (value: string) =>
    this.activeOptions.find((o) => o.value === value)?.label ?? '';

  readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  readonly searchQuery = signal<string>(this.route.snapshot.queryParams['search'] ?? '');

  readonly limit = computed(() => Number(this.params()['limit']) || DEFAULT_LIMIT);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);
  readonly activeFilter = computed(() => (this.params()['is_active'] as string) ?? '');

  readonly partnersResource = rxResource({
    params: () => ({
      search: (this.params()['search'] as string) || undefined,
      is_active: this.activeFilter() ? this.activeFilter() === 'true' : undefined,
      limit: this.limit(),
      offset: this.offset(),
    }),
    stream: ({ params }) => this.partnersService.listPartners(params),
  });

  readonly partners = computed<PartnerOverview[]>(() =>
    this.partnersResource.hasValue() ? this.partnersResource.value().partners : [],
  );
  readonly total = computed(() =>
    this.partnersResource.hasValue() ? this.partnersResource.value().total : 0,
  );
  readonly totalBalance = computed(() => this.partners().reduce((sum, p) => sum + p.balance, 0));
  readonly currentPage = computed(() => Math.floor(this.offset() / this.limit()) + 1);
  readonly totalPages = computed(() => Math.ceil(this.total() / this.limit()));
  readonly showingFrom = computed(() => Math.min(this.offset() + 1, this.total()));
  readonly showingTo = computed(() => Math.min(this.offset() + this.limit(), this.total()));
  readonly hasFilters = computed(() => !!this.params()['search'] || !!this.activeFilter());

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      this.updateQueryParams({ search: value.trim() || undefined, offset: undefined });
    }, 400);
  }

  onActiveChange(value: string | null | undefined): void {
    this.updateQueryParams({ is_active: value || undefined, offset: undefined });
  }

  clearFilters(): void {
    clearTimeout(this.debounceTimer);
    this.searchQuery.set('');
    this.updateQueryParams({ search: undefined, is_active: undefined, offset: undefined });
  }

  onPageChange(page: number): void {
    this.updateQueryParams({ offset: (page - 1) * this.limit() });
  }

  onLimitChange(value: string): void {
    this.updateQueryParams({ limit: value || undefined, offset: undefined });
  }

  private updateQueryParams(params: Record<string, string | number | undefined>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
    });
  }
}
