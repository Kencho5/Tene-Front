import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { ReferralOverview, ReferralPayoutRequest } from '@core/interfaces/referral.interface';
import { ReferralsAdminService } from '@core/services/admin/referrals.service';
import { ToastService } from '@core/services/toast.service';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { errorMessage } from '@utils/companies';
import { formatTetri } from '@utils/partners';

@Component({
  selector: 'app-referral-payout-dialog',
  imports: [AdminDialogComponent, HlmInputImports, HlmInputGroupImports, HlmLabelImports],
  templateUrl: './referral-payout-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferralPayoutDialogComponent {
  private readonly referralsService = inject(ReferralsAdminService);
  private readonly toastService = inject(ToastService);

  readonly referral = input.required<ReferralOverview | null>();
  readonly closed = output<void>();
  readonly saved = output<void>();

  readonly formatTetri = formatTetri;
  readonly amount = linkedSignal(() => ((this.referral()?.balance ?? 0) / 100).toFixed(2));
  readonly note = linkedSignal({ source: this.referral, computation: () => '' });
  readonly isPaying = signal(false);

  private readonly parsedAmount = computed(() => {
    const raw = this.amount().replace(',', '.').trim();
    return raw === '' ? NaN : Number(raw);
  });
  readonly amountError = computed(() => {
    const amount = Math.round(this.parsedAmount() * 100);
    const balance = this.referral()?.balance ?? 0;
    if (!Number.isFinite(amount) || amount <= 0) return 'მიუთითეთ სწორი თანხა';
    return amount > balance ? `თანხა აღემატება ბალანსს (${formatTetri(balance)})` : null;
  });

  close(): void {
    if (!this.isPaying()) this.closed.emit();
  }

  submit(): void {
    const referral = this.referral();
    if (!referral || this.isPaying() || this.amountError()) return;

    const payload: ReferralPayoutRequest = { amount: this.parsedAmount() };
    const note = this.note().trim();
    if (note) payload.note = note;

    this.isPaying.set(true);
    this.referralsService.createPayout(referral.user_id, payload).subscribe({
      next: (payout) => {
        this.isPaying.set(false);
        this.toastService.add('წარმატება', `დაფიქსირდა ${formatTetri(payout.amount)}`, 3000, 'success');
        this.saved.emit();
      },
      error: (error) => {
        this.isPaying.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'დაფიქსირება ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }
}
