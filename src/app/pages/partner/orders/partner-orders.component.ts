import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { Order } from '@core/interfaces/products.interface';
import { PartnerService } from '@core/services/partner/partner.service';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { formatDateTime } from '@utils/companies';
import {
  COMMISSION_STATE_LABELS,
  PARTNER_STATUS_FILTERS,
  commissionState,
  formatTetri,
  orderCustomerName,
  orderStatusDot,
  orderStatusLabel,
} from '@utils/partners';

const DEFAULT_LIMIT = 20;

@Component({
  selector: 'app-partner-orders',
  imports: [
    RouterLink,
    PaginationComponent,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmTableImports,
  ],
  templateUrl: './partner-orders.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerOrdersComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly partnerService = inject(PartnerService);
  private debounceTimer?: number;

  readonly formatTetri = formatTetri;
  readonly formatDateTime = formatDateTime;
  readonly statusLabel = orderStatusLabel;
  readonly statusDot = orderStatusDot;
  readonly customerName = orderCustomerName;
  readonly statusFilters = PARTNER_STATUS_FILTERS;
  readonly statusFilterToString = (value: string) =>
    this.statusFilters.find((f) => f.value === value)?.label ?? '';
  readonly commissionLabel = (order: Order) => COMMISSION_STATE_LABELS[commissionState(order.status)];
  readonly commissionState = commissionState;

  readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  readonly searchQuery = signal<string>(this.route.snapshot.queryParams['search'] ?? '');

  readonly limit = computed(() => Number(this.params()['limit']) || DEFAULT_LIMIT);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);
  readonly statusFilter = computed(() => (this.params()['status'] as string) ?? '');

  readonly ordersResource = rxResource({
    params: () => ({
      search: (this.params()['search'] as string) || undefined,
      status: this.statusFilter() || undefined,
      limit: this.limit(),
      offset: this.offset(),
    }),
    stream: ({ params }) => this.partnerService.listOrders(params),
  });

  readonly orders = computed<Order[]>(() =>
    this.ordersResource.hasValue() ? this.ordersResource.value().orders : [],
  );
  readonly total = computed(() => (this.ordersResource.hasValue() ? this.ordersResource.value().total : 0));
  readonly currentPage = computed(() => Math.floor(this.offset() / this.limit()) + 1);
  readonly totalPages = computed(() => Math.ceil(this.total() / this.limit()));
  readonly showingFrom = computed(() => Math.min(this.offset() + 1, this.total()));
  readonly showingTo = computed(() => Math.min(this.offset() + this.limit(), this.total()));
  readonly hasFilters = computed(() => !!this.params()['search'] || !!this.statusFilter());

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      this.updateQueryParams({ search: value.trim() || undefined, offset: undefined });
    }, 400);
  }

  onStatusChange(value: string | null | undefined): void {
    this.updateQueryParams({ status: value || undefined, offset: undefined });
  }

  clearFilters(): void {
    clearTimeout(this.debounceTimer);
    this.searchQuery.set('');
    this.updateQueryParams({ search: undefined, status: undefined, offset: undefined });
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
