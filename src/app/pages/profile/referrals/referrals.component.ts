import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, required, validate } from '@angular/forms/signals';
import { of } from 'rxjs';
import { ReferralOrder, ReferralProfile, ReferralUserPayout } from '@core/interfaces/referral.interface';
import { ReferralService } from '@core/services/referral/referral.service';
import { ToastService } from '@core/services/toast.service';
import { InputComponent } from '@shared/components/ui/input/input.component';
import { SpinnerComponent } from '@shared/components/ui/spinner/spinner.component';
import { SharedModule } from '@shared/shared.module';
import { errorMessage, formatDateTime } from '@utils/companies';
import { formatIban, isValidIban, normalizeIban } from '@utils/iban';
import { formatTetri } from '@utils/partners';
import { REFERRAL_STATE_DOTS, REFERRAL_STATE_LABELS } from '@utils/referrals';

type ReferralsView = 'code' | 'orders' | 'payouts';

const VIEW_TITLES: Record<ReferralsView, string> = {
  code: 'პრომო კოდი',
  orders: 'Affiliate შეკვეთები',
  payouts: 'Affiliate ანგარიშსწორება',
};

@Component({
  selector: 'app-referrals',
  imports: [SharedModule, InputComponent, SpinnerComponent],
  templateUrl: './referrals.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-w-0 flex-1' },
})
export class ReferralsComponent {
  private readonly referralService = inject(ReferralService);
  private readonly toastService = inject(ToastService);

  readonly view = input<ReferralsView>();
  readonly title = computed(() => VIEW_TITLES[this.view() ?? 'code']);
  readonly showCode = computed(() => this.shows('code'));
  readonly showOrders = computed(() => this.shows('orders'));
  readonly showPayouts = computed(() => this.shows('payouts'));

  readonly formatTetri = formatTetri;
  readonly formatDateTime = formatDateTime;
  readonly formatIban = formatIban;
  readonly stateLabels = REFERRAL_STATE_LABELS;
  readonly stateDots = REFERRAL_STATE_DOTS;

  readonly profileResource = rxResource({ stream: () => this.referralService.getProfile() });
  readonly profile = computed<ReferralProfile | null>(() =>
    this.profileResource.hasValue() ? this.profileResource.value() : null,
  );
  readonly account = computed(() => this.profile()?.account ?? null);
  private readonly code = computed(() => this.account()?.code);

  readonly ordersResource = rxResource({
    params: () => this.code(),
    stream: ({ params }) => (params ? this.referralService.listOrders() : of([])),
  });
  readonly orders = computed<ReferralOrder[]>(() =>
    this.ordersResource.hasValue() ? this.ordersResource.value() : [],
  );

  readonly payoutsResource = rxResource({
    params: () => this.code(),
    stream: ({ params }) => (params ? this.referralService.listPayouts() : of([])),
  });
  readonly payouts = computed<ReferralUserPayout[]>(() =>
    this.payoutsResource.hasValue() ? this.payoutsResource.value() : [],
  );

  readonly creating = signal(false);
  readonly editingBank = signal(false);
  readonly bankSubmitted = signal(false);
  readonly savingBank = signal(false);

  readonly bankModel = signal({ iban: '', account_holder: '' });
  readonly bankForm = form(this.bankModel, (path) => {
    required(path.account_holder, { message: 'მიუთითეთ ანგარიშის მფლობელი' });
    required(path.iban, { message: 'მიუთითეთ IBAN' });
    validate(path.iban, ({ value }) =>
      !value() || isValidIban(value())
        ? undefined
        : { kind: 'iban', message: 'IBAN არასწორია. ის იწყება GE-ით და შედგება 22 სიმბოლოსგან' },
    );
  });

  private shows(view: ReferralsView): boolean {
    return (this.view() ?? view) === view;
  }

  createLink(): void {
    if (this.creating()) return;
    this.creating.set(true);
    this.referralService.createLink().subscribe({
      next: (profile) => {
        this.creating.set(false);
        this.profileResource.set(profile);
      },
      error: (error) => {
        this.creating.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'კოდი ვერ შეიქმნა'), 5000, 'error');
      },
    });
  }

  openBankForm(): void {
    const account = this.account();
    this.bankModel.set({
      iban: account?.iban ? formatIban(account.iban) : '',
      account_holder: account?.account_holder ?? '',
    });
    this.bankSubmitted.set(false);
    this.editingBank.set(true);
  }

  saveBankDetails(): void {
    this.bankSubmitted.set(true);
    if (this.bankForm().invalid() || this.savingBank()) return;

    const { iban, account_holder } = this.bankModel();
    this.savingBank.set(true);
    this.referralService
      .saveBankDetails({ iban: normalizeIban(iban), account_holder: account_holder.trim() })
      .subscribe({
        next: (profile) => {
          this.savingBank.set(false);
          this.editingBank.set(false);
          this.profileResource.set(profile);
          this.toastService.add('წარმატებული', 'საბანკო რეკვიზიტები შენახულია', 3000, 'success');
        },
        error: (error) => {
          this.savingBank.set(false);
          this.toastService.add('შეცდომა', errorMessage(error, 'შენახვა ვერ მოხერხდა'), 5000, 'error');
        },
      });
  }

  async copy(text: string, message: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toastService.add('დაკოპირდა', message, 2000, 'success');
    } catch {
      this.toastService.add('შეცდომა', 'კოპირება ვერ მოხერხდა', 3000, 'error');
    }
  }
}
