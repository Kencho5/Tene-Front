import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PartnerPayout, PartnerPayoutRequest } from '@core/interfaces/partner.interface';
import { PartnersAdminService } from '@core/services/admin/partners.service';
import { ToastService } from '@core/services/toast.service';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { PartnerApiKeysComponent } from '@shared/components/partner-api-keys/partner-api-keys.component';
import { PartnerProductDiscountsComponent } from '@shared/components/admin/partner-product-discounts/partner-product-discounts.component';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { ACTIVITY_BADGE, errorMessage, formatDateTime } from '@utils/companies';
import { formatTetri } from '@utils/partners';

type Tab = 'payouts' | 'discounts' | 'api' | 'info';

const DEFAULT_TAB: Tab = 'payouts';

@Component({
  selector: 'app-admin-partner-detail',
  imports: [
    RouterLink,
    DecimalPipe,
    AdminDialogComponent,
    HlmTooltipImports,
    PartnerApiKeysComponent,
    PartnerProductDiscountsComponent,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmTableImports,
  ],
  templateUrl: './admin-partner-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminPartnerDetailComponent {
  private readonly partnersService = inject(PartnersAdminService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  readonly tab = input<string>();
  readonly partnerId = computed(() => Number(this.id()));

  readonly formatTetri = formatTetri;
  readonly formatDateTime = formatDateTime;
  readonly toNumber = Number;
  readonly activityBadge = ACTIVITY_BADGE;

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'payouts', label: 'გადახდები' },
    { id: 'discounts', label: 'ფასდაკლებები' },
    { id: 'api', label: 'API გასაღებები' },
    { id: 'info', label: 'ინფორმაცია' },
  ];
  readonly activeTab = computed<Tab>(() => this.tabs.find((t) => t.id === this.tab())?.id ?? DEFAULT_TAB);

  readonly partnerResource = rxResource({
    params: () => this.partnerId(),
    stream: ({ params }) => this.partnersService.getPartner(params),
  });

  readonly payoutsResource = rxResource({
    params: () => this.partnerId(),
    stream: ({ params }) => this.partnersService.listPayouts(params),
  });

  readonly partner = computed(() => (this.partnerResource.hasValue() ? this.partnerResource.value() : null));
  readonly payouts = computed<PartnerPayout[]>(() =>
    this.payoutsResource.hasValue() ? this.payoutsResource.value() : [],
  );

  readonly payoutAmount = signal('');
  readonly payoutNote = signal('');
  readonly payoutDialogOpen = signal(false);
  readonly isPaying = signal(false);

  private readonly parsedPayoutAmount = computed(() => {
    const raw = this.payoutAmount().replace(',', '.').trim();
    return raw === '' ? NaN : Number(raw);
  });

  readonly payoutError = computed(() => {
    const amount = this.parsedPayoutAmount();
    const balance = this.partner()?.balance ?? 0;
    if (!Number.isFinite(amount) || Math.round(amount * 100) <= 0) return 'მიუთითეთ სწორი თანხა';
    return Math.round(amount * 100) > balance ? `თანხა აღემატება ბალანსს (${formatTetri(balance)})` : null;
  });

  readonly payoutToDelete = signal<PartnerPayout | null>(null);
  readonly isDeleting = signal(false);

  readonly ordersQuery = computed(() => ({ partner_id: this.partnerId(), source: 'all' }));

  setTab(tab: Tab): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tab === DEFAULT_TAB ? undefined : tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  openPayout(): void {
    const partner = this.partner();
    if (!partner) return;
    this.payoutAmount.set((partner.balance / 100).toFixed(2));
    this.payoutNote.set('');
    this.payoutDialogOpen.set(true);
  }

  recordPayout(): void {
    const partner = this.partner();
    if (!partner || this.isPaying() || this.payoutError()) return;

    const payload: PartnerPayoutRequest = { amount: this.parsedPayoutAmount() };
    const note = this.payoutNote().trim();
    if (note) payload.note = note;

    this.isPaying.set(true);
    this.partnersService.createPayout(partner.user_id, payload).subscribe({
      next: (payout) => {
        this.isPaying.set(false);
        this.payoutDialogOpen.set(false);
        this.toastService.add('წარმატება', `დაფიქსირდა ${formatTetri(payout.amount)}`, 3000, 'success');
        this.reload();
      },
      error: (error) => {
        this.isPaying.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'დაფიქსირება ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  confirmDeletePayout(): void {
    const payout = this.payoutToDelete();
    if (!payout || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.partnersService.deletePayout(payout.partner_id, payout.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.payoutToDelete.set(null);
        this.toastService.add('წარმატება', 'ჩანაწერი წაიშალა', 3000, 'success');
        this.reload();
      },
      error: (error) => {
        this.isDeleting.set(false);
        this.payoutToDelete.set(null);
        this.toastService.add('შეცდომა', errorMessage(error, 'წაშლა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  closeDeleteDialog(): void {
    if (!this.isDeleting()) this.payoutToDelete.set(null);
  }

  private reload(): void {
    this.partnerResource.reload();
    this.payoutsResource.reload();
  }
}
