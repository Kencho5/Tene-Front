import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { ExportDataset } from '@core/interfaces/admin/companies.interface';
import { CompaniesService } from '@core/services/admin/companies.service';
import { ToastService } from '@core/services/toast.service';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCalendarImports } from '@spartan-ng/helm/calendar';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  CONTRACT_BADGE,
  CONTRACT_STATUS_LABELS,
  WASTE_TYPE_LABELS,
  downloadBlob,
  formatDate,
  formatKg,
  formatMoney,
  toDateInput,
} from '@utils/companies';
import { formatShortGeorgianDate, provideGeorgianCalendar } from '@utils/georgian-calendar';
import { map } from 'rxjs';

const PERIOD_PRESETS: ComboboxItems[] = [
  { label: 'ამ თვის', value: 'this_month' },
  { label: 'წინა თვის', value: 'last_month' },
  { label: 'ბოლო 30 დღე', value: 'last_30' },
  { label: 'ბოლო 90 დღე', value: 'last_90' },
  { label: 'ამ წლის', value: 'this_year' },
];

const EXPORT_ITEMS: ComboboxItems[] = [
  { label: 'ყველა მონაცემი', value: 'all' },
  { label: 'კომპანიები', value: 'companies' },
  { label: 'მისამართები', value: 'addresses' },
  { label: 'საკონტაქტო პირები', value: 'contacts' },
  { label: 'ხელშეკრულებები', value: 'contracts' },
  { label: 'ტარიფები', value: 'tariffs' },
  { label: 'გატანების ისტორია', value: 'pickups' },
  { label: 'ნარჩენების რაოდენობა', value: 'waste_totals' },
  { label: 'ინვოისები', value: 'invoices' },
];

@Component({
  selector: 'app-admin-company-reports',
  imports: [
    RouterLink,
    HlmButtonImports,
    HlmCalendarImports,
    HlmComboboxImports,
    HlmPopoverImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmTableImports,
  ],
  templateUrl: './admin-company-reports.component.html',
  providers: [provideGeorgianCalendar()],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCompanyReportsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly companiesService = inject(CompaniesService);
  private readonly toastService = inject(ToastService);

  readonly periodPresets = PERIOD_PRESETS;
  readonly exportItems = EXPORT_ITEMS;
  readonly wasteLabels = WASTE_TYPE_LABELS;
  readonly contractBadge = CONTRACT_BADGE;
  readonly contractLabels = CONTRACT_STATUS_LABELS;
  readonly formatDate = formatDate;
  readonly formatKg = formatKg;
  readonly formatMoney = formatMoney;
  readonly exportToString = (value: string) =>
    EXPORT_ITEMS.find((i) => i.value === value)?.label ?? '';
  readonly presetToString = (value: string) =>
    PERIOD_PRESETS.find((i) => i.value === value)?.label ?? '';
  readonly companyToString = (value: string) =>
    this.companyItems().find((i) => i.value === value)?.label ?? '';

  readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  readonly companyFilter = computed(() => this.params()['company_id'] ?? '');
  readonly fromFilter = computed(() => this.params()['from'] ?? '');
  readonly toFilter = computed(() => this.params()['to'] ?? '');
  readonly selectedPreset = signal('');
  readonly exportDataset = signal('all');
  readonly isExporting = signal(false);

  readonly today = new Date();
  readonly rangeOpen = signal(false);
  readonly rangeMonths = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 768px)')
      .pipe(map((state) => (state.matches ? 2 : 1))),
    { initialValue: 1 },
  );
  private readonly draftRangeStart = signal<Date | undefined>(undefined);
  readonly rangeStart = computed(() => this.draftRangeStart() ?? this.parseDateInput(this.fromFilter()));
  readonly rangeEnd = computed(() => (this.draftRangeStart() ? undefined : this.parseDateInput(this.toFilter())));
  readonly rangeLabel = computed(() => {
    const from = this.parseDateInput(this.fromFilter());
    const to = this.parseDateInput(this.toFilter());
    if (from && to) {
      return from.getTime() === to.getTime()
        ? formatShortGeorgianDate(from)
        : `${formatShortGeorgianDate(from)} – ${formatShortGeorgianDate(to)}`;
    }
    if (from) return `${formatShortGeorgianDate(from)}-დან`;
    if (to) return `${formatShortGeorgianDate(to)}-მდე`;
    return 'თარიღები';
  });

  private readonly filterParams = computed(() => ({
    company_id: Number(this.companyFilter()) || undefined,
    from: this.fromFilter() || undefined,
    to: this.toFilter() || undefined,
  }));

  readonly companiesResource = rxResource({
    stream: () => this.companiesService.listCompanies({ limit: 100 }),
  });
  readonly companyItems = computed<ComboboxItems[]>(() =>
    (this.companiesResource.value()?.companies ?? []).map((c) => ({
      value: String(c.id),
      label: c.name,
    })),
  );

  readonly reportResource = rxResource({
    params: () => this.filterParams(),
    stream: ({ params }) => this.companiesService.getReport(params),
  });
  readonly report = computed(() => this.reportResource.value());

  readonly contractsResource = rxResource({
    params: () => ({ company_id: Number(this.companyFilter()) || undefined, current_only: true }),
    stream: ({ params }) => this.companiesService.listContracts(params),
  });
  readonly attentionContracts = computed(() =>
    (this.contractsResource.value() ?? []).filter(
      (c) => c.status === 'expired' || c.status === 'expiring',
    ),
  );

  readonly maxWasteKg = computed(() =>
    Math.max(1, ...(this.report()?.waste_totals ?? []).map((w) => Number(w.quantity_kg))),
  );

  readonly totalWasteKg = computed(() =>
    (this.report()?.waste_totals ?? []).reduce((sum, w) => sum + Number(w.quantity_kg), 0),
  );

  readonly periodLabel = computed(() => {
    const from = this.fromFilter();
    const to = this.toFilter();
    if (!from && !to) return 'სრული პერიოდი';
    return `${from ? formatDate(from) : '...'} – ${to ? formatDate(to) : '...'}`;
  });

  setCompany(value: string | undefined): void {
    this.updateQueryParams({ company_id: value || undefined });
  }

  onRangeStartChange(date: Date | undefined): void {
    this.draftRangeStart.set(date);
  }

  onRangeEndChange(date: Date | undefined): void {
    const start = this.draftRangeStart();
    if (!start || !date) return;
    this.draftRangeStart.set(undefined);
    this.rangeOpen.set(false);
    this.selectedPreset.set('');
    this.updateQueryParams({ from: toDateInput(start), to: toDateInput(date) });
  }

  onRangeOpenChange(open: boolean): void {
    this.rangeOpen.set(open);
    if (!open) this.draftRangeStart.set(undefined);
  }

  private parseDateInput(value: string): Date | undefined {
    return value ? new Date(`${value}T00:00:00`) : undefined;
  }

  selectPreset(value: string | undefined): void {
    this.selectedPreset.set(value ?? '');
    if (!value) return;
    const today = new Date();
    let from = new Date(today);
    let to = new Date(today);
    switch (value) {
      case 'this_month':
        from = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case 'last_month':
        from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        to = new Date(today.getFullYear(), today.getMonth(), 0);
        break;
      case 'last_30':
        from.setDate(today.getDate() - 29);
        break;
      case 'last_90':
        from.setDate(today.getDate() - 89);
        break;
      case 'this_year':
        from = new Date(today.getFullYear(), 0, 1);
        break;
    }
    this.updateQueryParams({ from: toDateInput(from), to: toDateInput(to) });
  }

  clearFilters(): void {
    this.selectedPreset.set('');
    this.updateQueryParams({ company_id: undefined, from: undefined, to: undefined });
  }

  exportExcel(): void {
    if (this.isExporting()) return;
    const dataset = this.exportDataset();
    this.isExporting.set(true);
    this.companiesService
      .exportExcel({
        ...this.filterParams(),
        dataset: dataset === 'all' ? undefined : (dataset as ExportDataset),
      })
      .subscribe({
        next: (blob) => {
          this.isExporting.set(false);
          downloadBlob(blob, `${dataset === 'all' ? 'companies-report' : dataset}.xlsx`);
        },
        error: () => {
          this.isExporting.set(false);
          this.toastService.add('შეცდომა', 'Excel-ის ჩამოტვირთვა ვერ მოხერხდა', 4000, 'error');
        },
      });
  }

  private updateQueryParams(params: Record<string, string | undefined>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
