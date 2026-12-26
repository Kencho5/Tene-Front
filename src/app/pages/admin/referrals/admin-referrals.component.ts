import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { of } from 'rxjs';
import { UserResponse } from '@core/interfaces/admin/users.interface';
import {
  ReferralOverview,
  ReferralPayoutStatus,
  ReferralSettings,
  ReferralSummary,
} from '@core/interfaces/referral.interface';
import { AdminService } from '@core/services/admin/admin.service';
import { ReferralsAdminService } from '@core/services/admin/referrals.service';
import { ToastService } from '@core/services/toast.service';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { ReferralDeleteDialogComponent } from '@shared/components/admin/referral-delete-dialog/referral-delete-dialog.component';
import { ReferralPayoutDialogComponent } from '@shared/components/admin/referral-payout-dialog/referral-payout-dialog.component';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { errorMessage, formatDate } from '@utils/companies';
import { formatTetri } from '@utils/partners';
import {
  parsePercent,
  REFERRAL_PAYOUT_BADGE,
  REFERRAL_PAYOUT_LABELS,
  referralPayoutState,
} from '@utils/referrals';

const DEFAULT_LIMIT = 20;

@Component({
  selector: 'app-admin-referrals',
  imports: [
    RouterLink,
    DecimalPipe,
    AdminDialogComponent,
    PaginationComponent,
    ReferralDeleteDialogComponent,
    ReferralPayoutDialogComponent,
    HlmAutocompleteImports,
    HlmButtonImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSkeletonImports,
    HlmSwitchImports,
    HlmTableImports,
    HlmTooltipImports,
  ],
  templateUrl: './admin-referrals.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminReferralsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  private readonly referralsService = inject(ReferralsAdminService);
  private readonly toastService = inject(ToastService);
  private searchTimer?: number;
  private userTimer?: number;

  readonly formatTetri = formatTetri;
  readonly formatDate = formatDate;
  readonly toNumber = Number;
  readonly payoutState = referralPayoutState;
  readonly payoutLabels = REFERRAL_PAYOUT_LABELS;
  readonly payoutBadge = REFERRAL_PAYOUT_BADGE;

  readonly settingsResource = rxResource({ stream: () => this.referralsService.getSettings() });
  readonly settings = computed<ReferralSettings | null>(() =>
    this.settingsResource.hasValue() ? this.settingsResource.value() : null,
  );
  readonly settingsDialogOpen = signal(false);
  readonly enabledDraft = signal(false);
  readonly discountDraft = signal('');
  readonly rewardDraft = signal('');
  readonly discountInvalid = computed(() => parsePercent(this.discountDraft()) === null);
  readonly rewardInvalid = computed(() => parsePercent(this.rewardDraft()) === null);
  readonly isSavingSettings = signal(false);

  readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  readonly searchQuery = signal<string>(this.route.snapshot.queryParams['search'] ?? '');
  readonly limit = computed(() => Number(this.params()['limit']) || DEFAULT_LIMIT);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);
  readonly status = computed<ReferralPayoutStatus | undefined>(() => {
    const status = this.params()['status'];
    return status === 'due' || status === 'paid' ? status : undefined;
  });

  readonly summaryResource = rxResource({ stream: () => this.referralsService.getSummary() });
  readonly summary = computed<ReferralSummary | null>(() =>
    this.summaryResource.hasValue() ? this.summaryResource.value() : null,
  );
  readonly tabs = computed<{ status: ReferralPayoutStatus | undefined; label: string; count?: number }[]>(() => [
    { status: undefined, label: 'ყველა', count: this.summary()?.total_count },
    { status: 'due', label: 'გასაცემი', count: this.summary()?.due_count },
    { status: 'paid', label: 'გადახდილი', count: this.summary()?.paid_count },
  ]);

  readonly payoutTarget = signal<ReferralOverview | null>(null);
  readonly deleteTarget = signal<ReferralOverview | null>(null);

  readonly referralsResource = rxResource({
    params: () => ({
      search: (this.params()['search'] as string) || undefined,
      status: this.status(),
      limit: this.limit(),
      offset: this.offset(),
    }),
    stream: ({ params }) => this.referralsService.listReferrals(params),
  });
  readonly referrals = computed<ReferralOverview[]>(() =>
    this.referralsResource.hasValue() ? this.referralsResource.value().referrals : [],
  );
  readonly total = computed(() =>
    this.referralsResource.hasValue() ? this.referralsResource.value().total : 0,
  );
  readonly currentPage = computed(() => Math.floor(this.offset() / this.limit()) + 1);
  readonly totalPages = computed(() => Math.ceil(this.total() / this.limit()));
  readonly showingFrom = computed(() => Math.min(this.offset() + 1, this.total()));
  readonly showingTo = computed(() => Math.min(this.offset() + this.limit(), this.total()));
  readonly hasFilters = computed(() => !!this.params()['search'] || !!this.status());

  readonly addDialogOpen = signal(false);
  readonly isAdding = signal(false);
  readonly selectedUser = signal<UserResponse | null>(null);
  readonly userQuery = signal('');
  private readonly userTerm = signal('');
  readonly userToString = (user: UserResponse) => (user ? `${user.name} · ${user.email}` : '');
  readonly usersResource = rxResource({
    params: () => this.userTerm() || undefined,
    stream: ({ params }) =>
      params
        ? this.adminService.searchUsers(new URLSearchParams({ email: params, limit: '8' }).toString())
        : of(undefined),
  });
  readonly userResults = computed<UserResponse[]>(() =>
    this.usersResource.hasValue() ? (this.usersResource.value()?.users ?? []) : [],
  );

  openSettings(): void {
    const settings = this.settings();
    if (!settings) return;
    this.enabledDraft.set(settings.is_enabled);
    this.discountDraft.set(String(Number(settings.discount_percent)));
    this.rewardDraft.set(String(Number(settings.reward_percent)));
    this.settingsDialogOpen.set(true);
  }

  saveSettings(): void {
    const discount = parsePercent(this.discountDraft());
    const reward = parsePercent(this.rewardDraft());
    if (discount === null || reward === null || this.isSavingSettings()) return;

    this.isSavingSettings.set(true);
    this.referralsService
      .updateSettings({
        is_enabled: this.enabledDraft(),
        discount_percent: discount,
        reward_percent: reward,
      })
      .subscribe({
        next: (settings) => {
          this.isSavingSettings.set(false);
          this.settingsDialogOpen.set(false);
          this.settingsResource.set(settings);
          this.toastService.add('წარმატება', 'პირობები შენახულია', 3000, 'success');
        },
        error: (error) => {
          this.isSavingSettings.set(false);
          this.toastService.add('შეცდომა', errorMessage(error, 'შენახვა ვერ მოხერხდა'), 5000, 'error');
        },
      });
  }

  openAddDialog(): void {
    this.selectedUser.set(null);
    this.userQuery.set('');
    this.userTerm.set('');
    this.addDialogOpen.set(true);
  }

  onUserSearch(value: string): void {
    this.userQuery.set(value);
    clearTimeout(this.userTimer);
    this.userTimer = window.setTimeout(() => this.userTerm.set(value.trim()), 300);
  }

  addUser(): void {
    if (this.isAdding()) return;
    const user = this.selectedUser();
    if (!user) {
      this.toastService.add('შეცდომა', 'აირჩიეთ მომხმარებელი', 4000, 'error');
      return;
    }

    this.isAdding.set(true);
    this.referralsService.createReferral(user.id).subscribe({
      next: (referral) => {
        this.isAdding.set(false);
        this.addDialogOpen.set(false);
        this.router.navigate(['/admin/referrals', referral.user_id]);
      },
      error: (error) => {
        this.isAdding.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'დამატება ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => {
      this.updateQueryParams({ search: value.trim() || undefined, offset: undefined });
    }, 400);
  }

  setStatus(status: ReferralPayoutStatus | undefined): void {
    this.updateQueryParams({ status, offset: undefined });
  }

  onRowChanged(): void {
    this.payoutTarget.set(null);
    this.deleteTarget.set(null);
    this.summaryResource.reload();
    if (this.referrals().length === 1 && this.offset() > 0) {
      this.updateQueryParams({ offset: Math.max(0, this.offset() - this.limit()) || undefined });
    } else {
      this.referralsResource.reload();
    }
  }

  clearFilters(): void {
    clearTimeout(this.searchTimer);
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
