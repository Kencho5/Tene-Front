import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { CheckoutSession } from '@core/interfaces/admin/checkout-sessions.interface';
import { CheckoutStepKey } from '@core/services/checkout-analytics.service';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { AdminService } from '@core/services/admin/admin.service';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { getProductImageUrl } from '@utils/product-image-url';
import { PAYMENT_METHOD_LABELS } from '@pages/checkout/checkout.config';

interface TimelineItem {
  kind: 'start' | 'step' | 'purchase';
  step?: CheckoutStepKey;
  label: string;
  at: string;
  fields: string[];
  newDay?: boolean;
}

@Component({
  selector: 'app-admin-checkout-sessions',
  imports: [
    RouterLink,
    PaginationComponent,
    HlmBadgeImports,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSkeletonImports,
  ],
  templateUrl: './admin-checkout-sessions.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCheckoutSessionsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  private debounceTimer?: number;

  readonly searchQuery = signal('');
  readonly expandedSessionId = signal<string | null>(null);

  readonly outcomeOptions: ComboboxItems[] = [
    { label: 'ყველა', value: 'all' },
    { label: 'დასრულებული', value: 'completed' },
    { label: 'მიტოვებული', value: 'abandoned' },
  ];

  readonly stepOptions: ComboboxItems[] = [
    { label: 'ყველა ეტაპი', value: 'all' },
    { label: 'საკონტაქტო', value: 'contact' },
    { label: 'მიწოდება', value: 'delivery' },
    { label: 'მიმოხილვა', value: 'review' },
    { label: 'გადახდა', value: 'payment' },
  ];

  readonly stepToString = (value: string) =>
    this.stepOptions.find((o) => o.value === value)?.label ?? '';

  readonly outcomeToString = (value: string) =>
    this.outcomeOptions.find((o) => o.value === value)?.label ?? '';

  readonly params = toSignal(this.route.queryParams, {
    initialValue: {} as Params,
  });

  readonly searchResponse = rxResource({
    defaultValue: { sessions: [], total: 0, limit: 0, offset: 0 },
    params: () => {
      const p = { ...this.params() };
      if (p['outcome'] === 'all') delete p['outcome'];
      if (p['step'] === 'all') delete p['step'];
      return new URLSearchParams(p).toString();
    },
    stream: ({ params }) => this.adminService.searchCheckoutSessions(params),
  });

  readonly sessions = computed(() => this.searchResponse.value().sessions);
  readonly totalSessions = computed(() => this.searchResponse.value().total);
  readonly loading = computed(() => this.searchResponse.isLoading());

  readonly limit = computed(() => Number(this.params()['limit']) || 6);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);
  readonly currentPage = computed(() => Math.floor(this.offset() / this.limit()) + 1);
  readonly totalPages = computed(() => Math.ceil(this.totalSessions() / this.limit()));
  readonly showingFrom = computed(() => Math.min(this.offset() + 1, this.totalSessions()));
  readonly showingTo = computed(() => Math.min(this.offset() + this.limit(), this.totalSessions()));

  private readonly fieldLabels: Record<string, string> = {
    customer_type: 'პირის ტიპი',
    'individual.name': 'სახელი',
    'individual.surname': 'გვარი',
    'company.organization_type': 'ორგ. ტიპი',
    'company.organization_name': 'ორგანიზაცია',
    'company.organization_code': 'ს/კ',
    email: 'ელ. ფოსტა',
    phone_number: 'ტელეფონი',
    address: 'მისამართი',
    guest_city: 'ქალაქი',
    guest_region: 'რაიონი',
    guest_address: 'მისამართი',
    guest_details: 'დეტალები',
    delivery_type: 'მიწოდების ტიპი',
    delivery_time: 'მიწოდების დრო',
    payment_method: 'გადახდის მეთოდი',
    comment: 'კომენტარი',
  };

  private readonly hiddenFields = new Set(['customer_type', 'company.organization_type']);

  private readonly valueLabels: Record<string, Record<string, string>> = {
    delivery_type: {
      delivery: 'საკურიერო',
      pickup: 'ჩემით წავიღებ',
    },
    delivery_time: {
      same_day: 'იმავე დღეს',
      next_day: 'მეორე დღეს',
    },
    payment_method: PAYMENT_METHOD_LABELS,
  };

  fieldLabel(field: string): string {
    return this.fieldLabels[field] ?? field;
  }

  fieldValue(field: string, value: string): string {
    return this.valueLabels[field]?.[value] ?? value;
  }

  cartImageUrl(item: { product_id: string; image_uuid: string; image_extension: string }): string {
    return getProductImageUrl(item.product_id, item.image_uuid, item.image_extension);
  }

  displayName(session: CheckoutSession): string {
    const f = session.fields;
    const company = f['company.organization_name'];
    if (company) return company;
    const full = [f['individual.name'], f['individual.surname']].filter(Boolean).join(' ').trim();
    if (full) return full;
    return session.is_guest ? 'სტუმარი' : `User #${session.user_id}`;
  }

  private readonly fieldGroups: { title: string; fields: string[] }[] = [
    {
      title: 'კონტაქტი',
      fields: [
        'individual.name',
        'individual.surname',
        'company.organization_name',
        'company.organization_code',
        'email',
        'phone_number',
      ],
    },
    {
      title: 'მიწოდება',
      fields: [
        'delivery_type',
        'delivery_time',
        'address',
        'guest_city',
        'guest_region',
        'guest_address',
        'guest_details',
      ],
    },
    {
      title: 'გადახდა',
      fields: ['payment_method'],
    },
    {
      title: 'დამატებითი',
      fields: ['comment'],
    },
  ];

  private readonly wideFields = new Set(['address', 'guest_address', 'guest_details', 'comment']);

  fieldGroupsFor(
    session: CheckoutSession,
  ): { title: string; entries: { label: string; value: string; wide: boolean }[] }[] {
    const fields = session.fields;
    return this.fieldGroups
      .map((group) => ({
        title: group.title,
        entries: group.fields
          .filter((field) => fields[field] && !this.hiddenFields.has(field))
          .map((field) => ({
            label: this.fieldLabel(field),
            value: this.fieldValue(field, fields[field]),
            wide: this.wideFields.has(field),
          })),
      }))
      .filter((group) => group.entries.length > 0);
  }

  timelineFor(session: CheckoutSession): TimelineItem[] {
    const items: TimelineItem[] = [];
    for (const event of session.events ?? []) {
      const last = items[items.length - 1];
      switch (event.type) {
        case 'session_start':
          items.push({ kind: 'start', label: 'სესია დაიწყო', at: event.created_at, fields: [] });
          break;
        case 'step_view': {
          const label =
            event.step === 'processing'
              ? 'დამუშავება'
              : (this.steps.find((s) => s.key === event.step)?.label ?? event.step);
          if (last?.kind === 'step' && last.step === event.step) break;
          items.push({ kind: 'step', step: event.step, label, at: event.created_at, fields: [] });
          break;
        }
        case 'field_change': {
          if (!last || !event.field || this.hiddenFields.has(event.field)) break;
          const label = this.fieldLabel(event.field);
          if (!last.fields.includes(label)) last.fields.push(label);
          break;
        }
        case 'purchase':
          items.push({ kind: 'purchase', label: 'შეკვეთა გაფორმდა', at: event.created_at, fields: [] });
          break;
      }
    }
    let previousDay = '';
    for (const item of items) {
      const day = new Date(item.at).toDateString();
      item.newDay = day !== previousDay;
      previousDay = day;
    }
    return items;
  }

  sessionDuration(session: CheckoutSession): string {
    const events = session.events ?? [];
    if (events.length < 2) return '-';
    const ms =
      new Date(events[events.length - 1].created_at).getTime() - new Date(events[0].created_at).getTime();
    const minutes = Math.round(ms / 60000);
    if (minutes < 1) return '< 1 წთ';
    if (minutes < 60) return `${minutes} წთ`;
    const hours = Math.floor(minutes / 60);
    return minutes % 60 ? `${hours} სთ ${minutes % 60} წთ` : `${hours} სთ`;
  }

  cartQuantity(session: CheckoutSession): number {
    return (session.cart ?? []).reduce((sum, item) => sum + item.quantity, 0);
  }

  readonly copiedId = signal<string | null>(null);

  copySessionId(id: string): void {
    if (typeof navigator === 'undefined') return;
    navigator.clipboard.writeText(id).then(() => {
      this.copiedId.set(id);
      setTimeout(() => {
        if (this.copiedId() === id) this.copiedId.set(null);
      }, 2000);
    });
  }

  readonly steps: { key: CheckoutStepKey; label: string }[] = [
    { key: 'contact', label: 'კონტაქტი' },
    { key: 'delivery', label: 'მიწოდება' },
    { key: 'review', label: 'მიმოხილვა' },
    { key: 'payment', label: 'გადახდა' },
  ];

  stepReached(session: CheckoutSession, index: number): boolean {
    return (session.last_step_index ?? -1) >= index;
  }

  stepsCompleted(session: CheckoutSession): number {
    return Math.min((session.last_step_index ?? -1) + 1, this.steps.length);
  }
  orderStatusLabel(status: string | null): string {
    switch (status) {
      case 'approved':
        return 'გადახდილი';
      case 'pending':
        return 'მოლოდინში';
      case 'processing':
        return 'მუშავდება';
      case 'declined':
        return 'უარყოფილი';
      case 'expired':
        return 'ვადაგასული';
      default:
        return status ?? '';
    }
  }

  isPaid(session: CheckoutSession): boolean {
    return session.order_status === 'approved';
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('ka-GE', { month: 'short', day: 'numeric' });
  }

  formatTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString('ka-GE', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      const isNumeric = /^\d+$/.test(value);
      this.updateQueryParams({
        session_id: !isNumeric && value ? value : undefined,
        user_id: isNumeric ? value : undefined,
        offset: 0,
      });
    }, 400);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.updateQueryParams({ session_id: undefined, user_id: undefined, offset: 0 });
  }

  onOutcomeChange(value: string | undefined): void {
    this.updateQueryParams({ outcome: value ?? 'all', offset: 0 });
  }

  onStepChange(value: string | undefined): void {
    this.updateQueryParams({ step: value ?? 'all', offset: 0 });
  }

  onPageChange(page: number): void {
    this.updateQueryParams({ offset: (page - 1) * this.limit(), limit: this.limit() });
  }

  onLimitChangeValue(value: string): void {
    this.updateQueryParams({ limit: value || '6', offset: 0 });
  }

  toggleExpand(session: CheckoutSession): void {
    this.expandedSessionId.set(
      this.expandedSessionId() === session.session_id ? null : session.session_id,
    );
  }

  isExpanded(session: CheckoutSession): boolean {
    return this.expandedSessionId() === session.session_id;
  }

  private updateQueryParams(params: Record<string, string | number | undefined>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
    });
  }
}
