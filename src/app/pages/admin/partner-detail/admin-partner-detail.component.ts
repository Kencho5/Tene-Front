import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PartnerPayout, PartnerPayoutRequest } from '@core/interfaces/partner.interface';
import { PartnersAdminService } from '@core/services/admin/partners.service';
import { ToastService } from '@core/services/toast.service';
import { PartnerApiKeysComponent } from '@shared/components/partner-api-keys/partner-api-keys.component';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { errorMessage, formatDateTime } from '@utils/companies';
import { formatTetri } from '@utils/partners';

@Component({
  selector: 'app-admin-partner-detail',
  imports: [
    RouterLink,
    DecimalPipe,
    PartnerApiKeysComponent,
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

  readonly id = input.required<string>();
  readonly partnerId = computed(() => Number(this.id()));

  readonly formatTetri = formatTetri;
  readonly formatDateTime = formatDateTime;
  readonly toNumber = Number;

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
  readonly isPaying = signal(false);

  readonly payoutToDelete = signal<PartnerPayout | null>(null);
  readonly isDeleting = signal(false);

  readonly ordersQuery = computed(() => ({ partner_id: this.partnerId(), source: 'all' }));

  recordPayout(fullBalance: boolean): void {
    const partner = this.partner();
    if (!partner || this.isPaying()) return;

    const payload: PartnerPayoutRequest = {};
    if (!fullBalance) {
      const amount = Number(this.payoutAmount().replace(',', '.'));
      if (!Number.isFinite(amount) || amount <= 0) {
        this.toastService.add('შეცდომა', 'მიუთითეთ სწორი თანხა', 4000, 'error');
        return;
      }
      payload.amount = amount;
    } else if (partner.balance <= 0) {
      this.toastService.add('შეცდომა', 'ბალანსი ცარიელია', 4000, 'error');
      return;
    }
    const note = this.payoutNote().trim();
    if (note) payload.note = note;

    this.isPaying.set(true);
    this.partnersService.createPayout(partner.user_id, payload).subscribe({
      next: (payout) => {
        this.isPaying.set(false);
        this.payoutAmount.set('');
        this.payoutNote.set('');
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
