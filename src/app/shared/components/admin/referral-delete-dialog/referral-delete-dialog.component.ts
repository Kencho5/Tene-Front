import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { ReferralOverview } from '@core/interfaces/referral.interface';
import { ReferralsAdminService } from '@core/services/admin/referrals.service';
import { ToastService } from '@core/services/toast.service';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { errorMessage } from '@utils/companies';
import { formatTetri } from '@utils/partners';

@Component({
  selector: 'app-referral-delete-dialog',
  imports: [AdminDialogComponent],
  template: `
    <app-admin-dialog
      [open]="referral() !== null"
      title="რეფერალის წაშლა"
      [description]="description()"
      submitText="წაშლა"
      [danger]="true"
      [busy]="isDeleting()"
      (closed)="close()"
      (submitted)="submit()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferralDeleteDialogComponent {
  private readonly referralsService = inject(ReferralsAdminService);
  private readonly toastService = inject(ToastService);

  readonly referral = input.required<ReferralOverview | null>();
  readonly closed = output<void>();
  readonly deleted = output<void>();

  readonly isDeleting = signal(false);
  readonly description = computed(() => {
    const referral = this.referral();
    if (!referral) return '';
    const unpaid = referral.balance > 0 ? ` გასაცემი ${formatTetri(referral.balance)} დაიკარგება.` : '';
    return `${referral.name}: წაიშლება რეფერალური კოდი, ბალანსი და გადახდების ისტორია.${unpaid} მომხმარებელი და შეკვეთები დარჩება.`;
  });

  close(): void {
    if (!this.isDeleting()) this.closed.emit();
  }

  submit(): void {
    const referral = this.referral();
    if (!referral || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.referralsService.deleteReferral(referral.user_id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.toastService.add('წარმატება', 'რეფერალი წაიშალა', 3000, 'success');
        this.deleted.emit();
      },
      error: (error) => {
        this.isDeleting.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'წაშლა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }
}
