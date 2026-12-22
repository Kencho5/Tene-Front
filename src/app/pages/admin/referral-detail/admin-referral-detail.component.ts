import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ReferralOrder,
  ReferralOverview,
  ReferralPayout,
  ReferralPayoutRequest,
} from '@core/interfaces/referral.interface';
import { ReferralsAdminService } from '@core/services/admin/referrals.service';
import {
  isValidReferralCode,
  normalizeReferralCode,
} from '@core/services/referral/referral-code.service';
import { ToastService } from '@core/services/toast.service';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { ACTIVITY_BADGE, errorMessage, formatDateTime } from '@utils/companies';
import { formatTetri } from '@utils/partners';
import { parsePercent, REFERRAL_STATE_DOTS, REFERRAL_STATE_LABELS } from '@utils/referrals';

type Tab = 'payouts' | 'rewards' | 'info';

const DEFAULT_TAB: Tab = 'payouts';

@Component({
  selector: 'app-admin-referral-detail',
  imports: [
    RouterLink,
    AdminDialogComponent,
    HlmButtonImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSkeletonImports,
    HlmSwitchImports,
    HlmTableImports,
    HlmTooltipImports,
  ],
  templateUrl: './admin-referral-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminReferralDetailComponent {
  private readonly referralsService = inject(ReferralsAdminService);
  private readonly toastService = inject(ToastService);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  readonly tab = input<string>();
  private readonly userId = computed(() => Number(this.id()));

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'payouts', label: 'გადახდები' },
    { id: 'rewards', label: 'ჯილდოები' },
    { id: 'info', label: 'ინფორმაცია' },
  ];
  readonly activeTab = computed<Tab>(() => this.tabs.find((t) => t.id === this.tab())?.id ?? DEFAULT_TAB);

  readonly formatTetri = formatTetri;
  readonly formatDateTime = formatDateTime;
  readonly toNumber = Number;
  readonly activityBadge = ACTIVITY_BADGE;
  readonly stateLabels = REFERRAL_STATE_LABELS;
  readonly stateDots = REFERRAL_STATE_DOTS;

  readonly referralResource = rxResource({
    params: () => this.userId(),
    stream: ({ params }) => this.referralsService.getReferral(params),
  });
  readonly referral = computed<ReferralOverview | null>(() =>
    this.referralResource.hasValue() ? this.referralResource.value() : null,
  );

  readonly settingsResource = rxResource({ stream: () => this.referralsService.getSettings() });
  readonly globalDiscount = computed(() =>
    this.settingsResource.hasValue() ? String(Number(this.settingsResource.value().discount_percent)) : '',
  );
  readonly globalReward = computed(() =>
    this.settingsResource.hasValue() ? String(Number(this.settingsResource.value().reward_percent)) : '',
  );

  readonly ordersResource = rxResource({
    params: () => this.userId(),
    stream: ({ params }) => this.referralsService.listOrders(params),
  });
  readonly orders = computed<ReferralOrder[]>(() =>
    this.ordersResource.hasValue() ? this.ordersResource.value() : [],
  );

  readonly payoutsResource = rxResource({
    params: () => this.userId(),
    stream: ({ params }) => this.referralsService.listPayouts(params),
  });
  readonly payouts = computed<ReferralPayout[]>(() =>
    this.payoutsResource.hasValue() ? this.payoutsResource.value() : [],
  );

  readonly ordersQuery = computed(() => ({ referrer_id: this.userId(), source: 'all' }));

  readonly editDialogOpen = signal(false);
  readonly codeDraft = signal('');
  readonly codeInvalid = computed(() => !isValidReferralCode(this.codeDraft()));
  readonly discountDraft = signal('');
  readonly rewardDraft = signal('');
  readonly activeDraft = signal(true);
  readonly discountInvalid = computed(() => this.isInvalid(this.discountDraft()));
  readonly rewardInvalid = computed(() => this.isInvalid(this.rewardDraft()));
  readonly isSaving = signal(false);

  readonly payoutDialogOpen = signal(false);
  readonly payoutAmount = signal('');
  readonly payoutNote = signal('');
  readonly isPaying = signal(false);
  private readonly parsedPayoutAmount = computed(() => {
    const raw = this.payoutAmount().replace(',', '.').trim();
    return raw === '' ? NaN : Number(raw);
  });
  readonly payoutError = computed(() => {
    const amount = Math.round(this.parsedPayoutAmount() * 100);
    const balance = this.referral()?.balance ?? 0;
    if (!Number.isFinite(amount) || amount <= 0) return 'მიუთითეთ სწორი თანხა';
    return amount > balance ? `თანხა აღემატება ბალანსს (${formatTetri(balance)})` : null;
  });

  readonly payoutToDelete = signal<ReferralPayout | null>(null);
  readonly isDeleting = signal(false);

  setTab(tab: Tab): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tab === DEFAULT_TAB ? undefined : tab },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  openEdit(): void {
    const referral = this.referral();
    if (!referral) return;
    this.codeDraft.set(referral.code);
    this.discountDraft.set(this.percentText(referral.discount_percent));
    this.rewardDraft.set(this.percentText(referral.reward_percent));
    this.activeDraft.set(referral.is_active);
    this.editDialogOpen.set(true);
  }

  saveTerms(): void {
    if (this.codeInvalid() || this.discountInvalid() || this.rewardInvalid() || this.isSaving()) return;

    this.isSaving.set(true);
    this.referralsService
      .updateReferral(this.userId(), {
        code: normalizeReferralCode(this.codeDraft()),
        discount_percent: parsePercent(this.discountDraft()),
        reward_percent: parsePercent(this.rewardDraft()),
        is_active: this.activeDraft(),
      })
      .subscribe({
        next: (referral) => {
          this.isSaving.set(false);
          this.editDialogOpen.set(false);
          this.referralResource.set(referral);
          this.toastService.add('წარმატება', 'რეფერალი განახლდა', 3000, 'success');
        },
        error: (error) => {
          this.isSaving.set(false);
          this.toastService.add('შეცდომა', errorMessage(error, 'შენახვა ვერ მოხერხდა'), 5000, 'error');
        },
      });
  }

  openPayout(): void {
    const referral = this.referral();
    if (!referral) return;
    this.payoutAmount.set((referral.balance / 100).toFixed(2));
    this.payoutNote.set('');
    this.payoutDialogOpen.set(true);
  }

  recordPayout(): void {
    if (this.isPaying() || this.payoutError()) return;

    const payload: ReferralPayoutRequest = { amount: this.parsedPayoutAmount() };
    const note = this.payoutNote().trim();
    if (note) payload.note = note;

    this.isPaying.set(true);
    this.referralsService.createPayout(this.userId(), payload).subscribe({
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
    this.referralsService.deletePayout(payout.referrer_id, payout.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.payoutToDelete.set(null);
        this.toastService.add('წარმატება', 'ჩანაწერი წაიშალა', 3000, 'success');
        this.reload();
      },
      error: (error) => {
        this.isDeleting.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'წაშლა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  closeDeleteDialog(): void {
    if (!this.isDeleting()) this.payoutToDelete.set(null);
  }

  private percentText(value: string | null): string {
    return value === null ? '' : String(Number(value));
  }

  private isInvalid(value: string): boolean {
    return value.trim() !== '' && parsePercent(value) === null;
  }

  private reload(): void {
    this.referralResource.reload();
    this.payoutsResource.reload();
  }
}
