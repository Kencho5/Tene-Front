import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, required } from '@angular/forms/signals';
import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import {
  CompanyPickup,
  PickupConfirmResponse,
  PickupPhoto,
  PickupStatus,
  WasteType,
} from '@core/interfaces/admin/companies.interface';
import { CompaniesService } from '@core/services/admin/companies.service';
import { AuthService } from '@core/services/auth/auth-service.service';
import { ToastService } from '@core/services/toast.service';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCalendarImports } from '@spartan-ng/helm/calendar';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { catchError, map, of, switchMap } from 'rxjs';
import {
  PICKUP_BADGE,
  PICKUP_STATUS_ITEMS,
  PICKUP_STATUS_LABELS,
  WASTE_TYPE_ITEMS,
  WASTE_TYPE_LABELS,
  blankToNull,
  errorMessage,
  formatDate,
  formatKg,
  formatMoney,
  toDateInput,
  todayInput,
} from '@utils/companies';
import { formatShortGeorgianDate, provideGeorgianCalendar } from '@utils/georgian-calendar';

const DEFAULT_LIMIT = 20;
const MAX_PHOTOS_PER_UPLOAD = 10;

interface NewPhoto {
  file: File;
  preview: string;
}

interface PickupFormModel {
  company_id: string;
  address_id: string;
  pickup_date: string;
  waste_type: string;
  quantity_kg: string;
  manual_amount: boolean;
  amount: string;
  notes: string;
}

@Component({
  selector: 'app-admin-pickups',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    FormField,
    PaginationComponent,
    AdminDialogComponent,
    HlmButtonImports,
    HlmCalendarImports,
    HlmCheckboxImports,
    HlmComboboxImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmPopoverImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmTableImports,
    HlmTextareaImports,
    HlmTooltipImports,
  ],
  templateUrl: './admin-pickups.component.html',
  providers: [provideGeorgianCalendar()],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminPickupsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly companiesService = inject(CompaniesService);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);

  readonly isAdmin = this.authService.isAdmin;
  readonly columnCount = computed(() => (this.isAdmin() ? 8 : 7));
  readonly wasteItems = WASTE_TYPE_ITEMS;
  readonly statusItems = PICKUP_STATUS_ITEMS;
  readonly wasteLabels = WASTE_TYPE_LABELS;
  readonly statusLabels = PICKUP_STATUS_LABELS;
  readonly statusBadge = PICKUP_BADGE;
  readonly formatDate = formatDate;
  readonly formatKg = formatKg;
  readonly formatMoney = formatMoney;
  readonly wasteFilterOptions: ComboboxItems[] = [{ label: 'ყველა ნარჩენი', value: 'all' }, ...WASTE_TYPE_ITEMS];
  readonly statusFilterOptions: ComboboxItems[] = [{ label: 'ყველა სტატუსი', value: 'all' }, ...PICKUP_STATUS_ITEMS];
  readonly wasteToString = (value: string) => WASTE_TYPE_ITEMS.find((i) => i.value === value)?.label ?? '';
  readonly wasteFilterToString = (value: string) =>
    this.wasteFilterOptions.find((i) => i.value === value)?.label ?? '';
  readonly statusFilterToString = (value: string) =>
    this.statusFilterOptions.find((i) => i.value === value)?.label ?? '';
  readonly companyToString = (value: string) => this.companyItems().find((i) => i.value === value)?.label ?? '';
  readonly addressToString = (value: string) => this.addressOptions().find((i) => i.value === value)?.label ?? '';

  readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  readonly limit = computed(() => Number(this.params()['limit']) || DEFAULT_LIMIT);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);
  readonly companyFilter = computed(() => this.params()['company_id'] ?? '');
  readonly wasteFilter = computed(() => this.params()['waste_type'] ?? '');
  readonly statusFilter = computed(() => this.params()['status'] ?? '');
  readonly fromFilter = computed(() => this.params()['from'] ?? '');
  readonly toFilter = computed(() => this.params()['to'] ?? '');
  readonly hasFilters = computed(
    () =>
      !!(this.companyFilter() || this.wasteFilter() || this.statusFilter() || this.fromFilter() || this.toFilter()),
  );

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
    return 'პერიოდი';
  });

  readonly companiesResource = rxResource({
    stream: () => this.companiesService.listPickupCompanies(),
  });
  readonly companyItems = computed<ComboboxItems[]>(() =>
    (this.companiesResource.value() ?? []).map((c) => ({
      value: String(c.id),
      label: c.name,
    })),
  );

  readonly pickupsResource = rxResource({
    params: () => ({
      company_id: Number(this.companyFilter()) || undefined,
      waste_type: (this.wasteFilter() || undefined) as WasteType | undefined,
      status: (this.statusFilter() || undefined) as PickupStatus | undefined,
      from: this.fromFilter() || undefined,
      to: this.toFilter() || undefined,
      limit: this.limit(),
      offset: this.offset(),
    }),
    stream: ({ params }) => this.companiesService.listPickups(params),
  });

  readonly pickups = computed<CompanyPickup[]>(() => this.pickupsResource.value()?.pickups ?? []);
  readonly total = computed(() => this.pickupsResource.value()?.total ?? 0);
  readonly currentPage = computed(() => Math.floor(this.offset() / this.limit()) + 1);
  readonly totalPages = computed(() => Math.ceil(this.total() / this.limit()));
  readonly showingFrom = computed(() => Math.min(this.offset() + 1, this.total()));
  readonly showingTo = computed(() => Math.min(this.offset() + this.limit(), this.total()));

  readonly isSaving = signal(false);
  readonly busyPickupId = signal<number | null>(null);
  readonly dialog = signal<{ id?: number } | null>(null);
  readonly deleteTarget = signal<CompanyPickup | null>(null);

  readonly newPhotos = signal<NewPhoto[]>([]);
  readonly photoPickupId = signal<number | null>(null);
  readonly photoPickup = computed(() => this.pickups().find((p) => p.id === this.photoPickupId()) ?? null);
  readonly photoBusy = signal(false);

  readonly model = signal<PickupFormModel>(this.emptyModel());
  readonly pickupForm = form(this.model, (path) => {
    required(path.company_id, { message: 'აირჩიეთ კომპანია' });
    required(path.pickup_date, { message: 'თარიღი აუცილებელია' });
    required(path.waste_type, { message: 'აირჩიეთ ნარჩენის ტიპი' });
    required(path.quantity_kg, { message: 'რაოდენობა აუცილებელია' });
  });

  readonly pickupDateOpen = signal(false);
  readonly pickupDate = computed(() => this.parseDateInput(this.model().pickup_date));

  private readonly selectedCompanyId =computed(() => Number(this.model().company_id) || null);
  readonly selectedCompany = computed(
    () => this.companiesResource.value()?.find((c) => c.id === this.selectedCompanyId()) ?? null,
  );

  readonly selectedCompanyResource = rxResource({
    params: () => (this.isAdmin() ? (this.selectedCompanyId() ?? undefined) : undefined),
    stream: ({ params }) => (params ? this.companiesService.getCompany(params) : of(undefined)),
  });

  readonly addressItems = computed(() => this.selectedCompany()?.addresses ?? []);
  readonly addressOptions = computed<ComboboxItems[]>(() =>
    this.addressItems().map((a) => ({
      value: String(a.id),
      label: a.label ? `${a.label}, ${a.address}` : a.address,
    })),
  );

  readonly applicableTariff = computed(() => {
    const company = this.selectedCompanyResource.value();
    const { waste_type, pickup_date } = this.model();
    if (!company || !waste_type || !pickup_date) return null;
    return (
      company.tariff_history
        .filter((t) => t.waste_type === waste_type && t.effective_from <= pickup_date)
        .sort((a, b) => b.effective_from.localeCompare(a.effective_from))[0] ?? null
    );
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearNewPhotos());

    const snapshot = this.route.snapshot.queryParams;
    if (snapshot['new']) {
      this.openCreate(snapshot['company_id']);
      this.updateQueryParams({ new: undefined });
    }

    effect(() => {
      const addresses = this.addressItems();
      const current = this.model().address_id;
      if (current && !addresses.some((a) => String(a.id) === current)) {
        this.model.update((m) => ({ ...m, address_id: '' }));
      } else if (!current && addresses.length === 1 && this.dialog() && !this.dialog()?.id) {
        this.model.update((m) => ({ ...m, address_id: String(addresses[0].id) }));
      }
    });
  }

  private emptyModel(companyId = ''): PickupFormModel {
    return {
      company_id: companyId,
      address_id: '',
      pickup_date: todayInput(),
      waste_type: 'plastic',
      quantity_kg: '',
      manual_amount: false,
      amount: '',
      notes: '',
    };
  }

  setFilter(key: string, value: string | undefined): void {
    this.updateQueryParams({ [key]: value || undefined, offset: undefined });
  }

  onRangeStartChange(date: Date | undefined): void {
    this.draftRangeStart.set(date);
  }

  onRangeEndChange(date: Date | undefined): void {
    const start = this.draftRangeStart();
    if (!start || !date) return;
    this.draftRangeStart.set(undefined);
    this.rangeOpen.set(false);
    this.updateQueryParams({ from: toDateInput(start), to: toDateInput(date), offset: undefined });
  }

  onRangeOpenChange(open: boolean): void {
    this.rangeOpen.set(open);
    if (!open) this.draftRangeStart.set(undefined);
  }

  onPickupDateChange(date: Date | undefined): void {
    this.pickupDateOpen.set(false);
    if (date) this.pickupForm.pickup_date().value.set(toDateInput(date));
  }

  private parseDateInput(value: string): Date | undefined {
    return value ? new Date(`${value}T00:00:00`) : undefined;
  }

  clearFilters(): void {
    this.updateQueryParams({
      company_id: undefined,
      waste_type: undefined,
      status: undefined,
      from: undefined,
      to: undefined,
      offset: undefined,
    });
  }

  onPageChange(page: number): void {
    this.updateQueryParams({ offset: (page - 1) * this.limit() });
  }

  onLimitChange(value: string): void {
    this.updateQueryParams({ limit: value || undefined, offset: undefined });
  }

  openCreate(companyId?: string): void {
    this.clearNewPhotos();
    this.model.set(this.emptyModel(companyId ?? this.companyFilter()));
    this.dialog.set({});
  }

  closeDialog(): void {
    this.clearNewPhotos();
    this.dialog.set(null);
  }

  onPhotosSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []).filter((f) => f.type.startsWith('image/'));
    input.value = '';
    const room = MAX_PHOTOS_PER_UPLOAD - this.newPhotos().length;
    if (files.length > room) {
      this.toastService.add('შეცდომა', `მაქსიმუმ ${MAX_PHOTOS_PER_UPLOAD} ფოტო ერთდროულად`, 4000, 'error');
    }
    const added = files.slice(0, Math.max(room, 0)).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    this.newPhotos.update((list) => [...list, ...added]);
  }

  removeNewPhoto(photo: NewPhoto): void {
    URL.revokeObjectURL(photo.preview);
    this.newPhotos.update((list) => list.filter((p) => p !== photo));
  }

  private clearNewPhotos(): void {
    this.newPhotos().forEach((p) => URL.revokeObjectURL(p.preview));
    this.newPhotos.set([]);
  }

  openPhotos(pickup: CompanyPickup): void {
    this.clearNewPhotos();
    this.photoPickupId.set(pickup.id);
  }

  closePhotos(): void {
    this.clearNewPhotos();
    this.photoPickupId.set(null);
  }

  canDeletePhoto(pickup: CompanyPickup): boolean {
    return this.isAdmin() || pickup.status === 'pending';
  }

  uploadPhotos(): void {
    const pickup = this.photoPickup();
    const files = this.newPhotos().map((p) => p.file);
    if (!pickup || files.length === 0 || this.photoBusy()) return;
    this.photoBusy.set(true);
    this.companiesService.uploadPickupPhotos(pickup.id, files).subscribe({
      next: () => {
        this.photoBusy.set(false);
        this.clearNewPhotos();
        this.pickupsResource.reload();
        this.toastService.add('წარმატება', 'ფოტოები აიტვირთა', 3000, 'success');
      },
      error: (e) => {
        this.photoBusy.set(false);
        this.pickupsResource.reload();
        this.toastService.add('შეცდომა', errorMessage(e, 'ფოტოს ატვირთვა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  deletePhoto(pickup: CompanyPickup, photo: PickupPhoto): void {
    if (this.photoBusy()) return;
    this.photoBusy.set(true);
    this.companiesService.deletePickupPhoto(pickup.id, photo.id).subscribe({
      next: () => {
        this.photoBusy.set(false);
        this.pickupsResource.reload();
      },
      error: (e) => {
        this.photoBusy.set(false);
        this.toastService.add('შეცდომა', errorMessage(e, 'ფოტოს წაშლა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  openEdit(pickup: CompanyPickup): void {
    this.clearNewPhotos();
    this.model.set({
      company_id: String(pickup.company_id),
      address_id: pickup.address_id ? String(pickup.address_id) : '',
      pickup_date: pickup.pickup_date,
      waste_type: pickup.waste_type,
      quantity_kg: String(Number(pickup.quantity_kg)),
      manual_amount: pickup.amount_overridden,
      amount: pickup.amount_overridden ? String(Number(pickup.amount)) : '',
      notes: pickup.notes ?? '',
    });
    this.dialog.set({ id: pickup.id });
  }

  save(): void {
    const dialog = this.dialog();
    if (!dialog || this.isSaving()) return;
    if (this.pickupForm().invalid()) {
      const first = this.pickupForm().errorSummary()[0]?.message;
      this.toastService.add('შეცდომა', first || 'შეავსეთ აუცილებელი ველები', 4000, 'error');
      return;
    }
    const value = this.model();
    const quantity = Number(value.quantity_kg);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      this.toastService.add('შეცდომა', 'რაოდენობა 0-ზე მეტი უნდა იყოს', 4000, 'error');
      return;
    }
    const amount = this.isAdmin() && value.manual_amount ? Number(value.amount) : null;
    if (amount !== null && (!Number.isFinite(amount) || amount < 0 || value.amount.trim() === '')) {
      this.toastService.add('შეცდომა', 'მიუთითეთ სწორი ღირებულება', 4000, 'error');
      return;
    }

    const files = this.newPhotos().map((p) => p.file);
    this.isSaving.set(true);
    this.companiesService
      .savePickup(
        {
          company_id: Number(value.company_id),
          address_id: Number(value.address_id) || null,
          pickup_date: value.pickup_date,
          waste_type: value.waste_type as WasteType,
          quantity_kg: quantity,
          amount,
          notes: blankToNull(value.notes),
          defer_invoice_email: files.length > 0,
        },
        dialog.id,
      )
      .pipe(
        switchMap((response) => {
          if (files.length === 0) return of(response);
          return this.companiesService.uploadPickupPhotos(response.pickup.id, files).pipe(
            map(() => response),
            catchError((e) => {
              this.toastService.add(
                'ფოტო ვერ აიტვირთა',
                errorMessage(e, 'გატანა შენახულია, ფოტო ხელახლა ატვირთეთ'),
                6000,
                'error',
              );
              return of(response);
            }),
          );
        }),
        switchMap((response) => {
          if (files.length === 0 || !response.invoice) return of(response);
          return this.companiesService.sendDeferredInvoice(response.pickup.id).pipe(
            map((delivery) => ({ ...response, delivery })),
            catchError(() => of(response)),
          );
        }),
      )
      .subscribe({
        next: (response) => {
          this.isSaving.set(false);
          this.closeDialog();
          this.pickupsResource.reload();
          if (response.invoice) {
            this.notifyConfirmed(response);
          } else {
            this.toastService.add(
              'წარმატება',
              dialog.id ? 'გატანა განახლდა' : 'გატანა დაფიქსირდა და ელოდება დადასტურებას',
              3500,
              'success',
            );
          }
        },
        error: (e) => {
          this.isSaving.set(false);
          this.toastService.add('შეცდომა', errorMessage(e, 'გატანის შენახვა ვერ მოხერხდა'), 5000, 'error');
        },
      });
  }

  confirm(pickup: CompanyPickup): void {
    if (this.busyPickupId()) return;
    this.busyPickupId.set(pickup.id);
    this.companiesService.confirmPickup(pickup.id).subscribe({
      next: (response) => {
        this.busyPickupId.set(null);
        this.pickupsResource.reload();
        this.notifyConfirmed(response);
      },
      error: (e) => {
        this.busyPickupId.set(null);
        this.toastService.add('შეცდომა', errorMessage(e, 'დადასტურება ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  private notifyConfirmed(response: PickupConfirmResponse): void {
    const number = response.invoice?.invoice_number ?? '';
    const delivery = response.delivery;
    if (delivery?.success) {
      this.toastService.add(
        'ინვოისი გაიგზავნა',
        `${number} → ${delivery.recipients.join(', ')}`,
        5000,
        'success',
      );
    } else {
      this.toastService.add(
        `ინვოისი ${number} შეიქმნა`,
        delivery?.error || 'ელფოსტით გაგზავნა ვერ მოხერხდა. სცადეთ ინვოისების გვერდიდან',
        7000,
        'error',
      );
    }
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target || this.isSaving()) return;
    this.isSaving.set(true);
    this.companiesService.deletePickup(target.id).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.deleteTarget.set(null);
        this.pickupsResource.reload();
        this.toastService.add('წარმატება', 'გატანა წაიშალა', 3000, 'success');
      },
      error: (e) => {
        this.isSaving.set(false);
        this.deleteTarget.set(null);
        this.toastService.add('შეცდომა', errorMessage(e, 'წაშლა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  private updateQueryParams(params: Record<string, string | number | undefined>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
