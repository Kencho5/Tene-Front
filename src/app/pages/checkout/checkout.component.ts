import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { DecimalPipe, NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { email, FormField, form, hidden, required, submit, validate } from '@angular/forms/signals';
import { catchError, EMPTY, forkJoin, mergeMap, Observable, of, switchMap, tap } from 'rxjs';
import {
  CheckoutFields,
  CheckoutPaymentMethod,
  CheckoutRequest,
} from '@core/interfaces/products.interface';
import { CompressImageService } from '@core/services/compress-image.service';
import { organizationTypes } from '@utils/organizationTypes';
import { CartService } from '@core/services/products/cart.service';
import { OrderService } from '@core/services/order.service';
import { Router } from '@angular/router';
import { ToastService } from '@core/services/toast.service';
import { AddressService } from '@core/services/address.service';
import { CartItemComponent } from '@shared/components/cart-item/cart-item.component';
import { PriceSummaryComponent } from '@shared/components/price-summary/price-summary.component';
import { ConfirmationModalComponent } from '@shared/components/ui/confirmation-modal/confirmation-modal.component';
import { InputComponent } from '@shared/components/ui/input/input.component';
import { ComboboxComponent } from '@shared/components/ui/combobox/combobox.component';
import { DropdownComponent } from '@shared/components/ui/dropdown/dropdown.component';
import { AddressData } from '@core/interfaces/address.interface';
import { AddressFormModalComponent } from '@shared/components/address-form-modal/address-form-modal.component';
import { georgianCities } from '@shared/components/address-form-modal/georgian-cities';
import { AuthService } from '@core/services/auth/auth-service.service';
import { PhoneNumberService } from '@core/services/phone-number.service';
import { PhoneNumber } from '@core/interfaces/phone-number.interface';
import { PhoneVerificationComponent } from '@shared/components/phone-verification/phone-verification.component';
import { ReferralQuoteRequest } from '@core/interfaces/referral.interface';
import { ReferralService } from '@core/services/referral/referral.service';
import {
  normalizeReferralCode,
  ReferralCodeService,
} from '@core/services/referral/referral-code.service';
import { ReferralCodeComponent } from '@shared/components/referral-code/referral-code.component';
import { errorMessage } from '@utils/companies';
import { formatPhoneNumber, isValidPhoneNumber, normalizePhoneNumber } from '@utils/phone-number';
import { DeliveryPricingService } from './delivery-pricing.service';
import {
  cashOnDeliveryFee,
  CHECKOUT_STRINGS,
  PAYMENT_METHOD_LABELS,
  TBILISI_REGIONS,
} from './checkout.config';
import {
  CheckoutAnalyticsEvent,
  CheckoutAnalyticsService,
  CheckoutCartItem,
  CheckoutStepKey,
} from '@core/services/checkout-analytics.service';

type StepKey = CheckoutStepKey;

const CHECKOUT_STORAGE_KEY = 'checkout_form';
const CHECKOUT_SESSION_KEY = 'checkout_session_id';

const COMMENT_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_COMMENT_IMAGES = 5;

interface PendingCommentImage {
  id: string;
  file: File;
  previewUrl: string;
}

interface StepInfo {
  key: StepKey;
  label: string;
  shortLabel: string;
}

@Component({
  selector: 'app-checkout',
  imports: [
    NgClass,
    DecimalPipe,
    PriceSummaryComponent,
    CartItemComponent,
    ConfirmationModalComponent,
    InputComponent,
    ComboboxComponent,
    DropdownComponent,
    AddressFormModalComponent,
    PhoneVerificationComponent,
    ReferralCodeComponent,
    FormField,
  ],
  templateUrl: './checkout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focusout)': 'onFieldBlur()',
  },
})
export class CheckoutComponent {
  readonly cartService = inject(CartService);
  readonly orderService = inject(OrderService);
  private readonly router = inject(Router);
  readonly toastService = inject(ToastService);
  readonly addressService = inject(AddressService);
  readonly authService = inject(AuthService);
  private readonly deliveryPricing = inject(DeliveryPricingService);
  private readonly analytics = inject(CheckoutAnalyticsService);
  private readonly compressImageService = inject(CompressImageService);
  private readonly phoneNumberService = inject(PhoneNumberService);
  private readonly referralService = inject(ReferralService);
  private readonly referralCodeService = inject(ReferralCodeService);

  readonly isGuest = computed(() => !this.authService.isAuthenticated());
  readonly georgianCities = georgianCities;
  readonly tbilisiRegions = TBILISI_REGIONS;

  readonly paymentMethods: { value: CheckoutPaymentMethod; label: string; description: string }[] = [
    {
      value: 'card',
      label: PAYMENT_METHOD_LABELS['card'],
      description: 'Visa / Mastercard (0% საკომისიო)',
    },
    {
      value: 'cash_on_delivery',
      label: PAYMENT_METHOD_LABELS['cash_on_delivery'],
      description: 'ნაღდი ან ბარათი მიღებისას (+2₾ / 5%)',
    },
  ];

  paymentMethodLabel(value: string): string {
    return PAYMENT_METHOD_LABELS[value] ?? value;
  }

  cityLabel(value: string): string {
    return georgianCities.find((c) => c.value === value)?.label ?? value;
  }

  regionLabel(value: string): string {
    return TBILISI_REGIONS.find((r) => r.value === value)?.label ?? value;
  }

  readonly timeAllowsSameDay = this.deliveryPricing.timeAllowsSameDay;

  readonly selectedAddressDisplay = computed(() => {
    const id = this.checkoutForm.address().value();
    return this.addresses().find((a) => String(a.id) === id)?.address ?? '';
  });

  readonly selectedAddressCity = computed(() => {
    if (this.isGuest()) return this.checkoutForm.guest_city().value();
    const id = this.checkoutForm.address().value();
    return this.addresses().find((a) => String(a.id) === id)?.city ?? '';
  });

  readonly selectedAddressRegion = computed(() => {
    if (this.isGuest()) return this.checkoutForm.guest_region().value();
    const id = this.checkoutForm.address().value();
    return this.addresses().find((a) => String(a.id) === id)?.region ?? '';
  });

  readonly isTbilisiSelected = computed(() => this.selectedAddressCity() === 'tbilisi');

  private readonly pricing = this.deliveryPricing.create({
    city: this.selectedAddressCity,
    region: this.selectedAddressRegion,
    deliveryTime: computed(() => this.checkoutForm.delivery_time().value()),
    deliveryType: computed(() => this.checkoutForm.delivery_type().value()),
  });

  readonly sameDayAvailable = this.pricing.sameDayAvailable;
  readonly sameDayUnavailableReason = this.pricing.sameDayUnavailableReason;
  readonly deliveryNotice = this.pricing.deliveryNotice;
  readonly deliveryPrice = this.pricing.deliveryPrice;
  readonly sameDayPrice = this.pricing.sameDayPrice;
  readonly nextDayPrice = this.pricing.nextDayPrice;
  readonly deliveryTimeOptions = this.pricing.deliveryTimeOptions;
  readonly nextDayLabelPrefix = this.pricing.nextDayLabelPrefix;

  readonly cashOnDeliveryUnavailableReason = CHECKOUT_STRINGS.cashOnDeliveryUnavailable;

  readonly cashOnDeliveryAvailable = computed(
    () => this.checkoutForm.delivery_time().value() !== 'same_day',
  );

  isPaymentMethodDisabled(method: CheckoutPaymentMethod): boolean {
    return method === 'cash_on_delivery' && !this.cashOnDeliveryAvailable();
  }

  readonly paymentFee = computed(() =>
    this.checkoutForm.payment_method().value() === 'cash_on_delivery' &&
    this.checkoutForm.delivery_type().value() !== 'pickup'
      ? cashOnDeliveryFee(this.cartService.totalPrice() - this.referralDiscount())
      : 0,
  );

  private readonly referralProgram = rxResource({
    stream: () => this.referralService.getProgram(),
  });
  readonly referralEnabled = computed(
    () => this.referralProgram.hasValue() && this.referralProgram.value().is_enabled,
  );

  readonly referralCode = signal(this.referralCodeService.readForCheckout());
  private readonly pastContactStep = computed(() => this.currentStepIndex() > 0);

  readonly referralQuote = rxResource({
    params: (): ReferralQuoteRequest | undefined => {
      const code = this.referralCode();
      const phone = this.normalizedPhone();
      const token = this.phoneVerificationToken();
      if (!code || !phone || !this.referralEnabled() || !this.pastContactStep()) return undefined;
      return {
        code,
        phone_number: phone,
        ...(token ? { phone_verification_token: token } : {}),
        items: this.cartItems(),
      };
    },
    stream: ({ params }) => this.referralService.quote(params),
  });
  readonly appliedReferral = computed(() =>
    this.referralQuote.hasValue() ? this.referralQuote.value() : null,
  );
  readonly referralDiscount = computed(() => Number(this.appliedReferral()?.discount ?? 0));
  readonly referralError = computed(() => {
    const error = this.referralQuote.error();
    return error ? errorMessage(error, 'კოდის შემოწმება ვერ მოხერხდა') : '';
  });

  applyReferralCode(value: string): void {
    const code = normalizeReferralCode(value);
    if (code === this.referralCode()) {
      this.referralQuote.reload();
      return;
    }
    this.referralCode.set(code);
    this.referralCodeService.setForCheckout(code);
  }

  removeReferralCode(): void {
    this.referralCode.set('');
    this.referralCodeService.clear();
  }

  readonly checkoutLoading = signal(false);

  readonly commentImages = signal<PendingCommentImage[]>([]);
  readonly commentImageAccept = COMMENT_IMAGE_TYPES.join(',');
  readonly maxCommentImages = MAX_COMMENT_IMAGES;
  readonly canAddCommentImages = computed(
    () => this.commentImages().length < MAX_COMMENT_IMAGES,
  );

  readonly organizationTypes = organizationTypes;

  readonly submitted = signal(false);
  private readonly scrollPending = signal(false);
  private readonly errorElements = viewChildren<ElementRef<HTMLElement>>('errorAnchor');

  readonly loading = signal({
    addresses: true,
  });

  readonly addresses = signal<AddressData[]>([]);

  readonly savedPhones = signal<PhoneNumber[]>([]);
  readonly formatPhoneNumber = formatPhoneNumber;
  readonly verificationCode = signal('');
  readonly verificationCodeSent = signal(false);
  readonly phoneVerifying = signal(false);
  private readonly phoneVerification = signal<{ phone: string; token: string } | null>(null);

  readonly normalizedPhone = computed(() =>
    normalizePhoneNumber(this.checkoutForm.phone_number().value()),
  );

  readonly phoneVerificationToken = computed(() => {
    const verification = this.phoneVerification();
    return verification && verification.phone === this.normalizedPhone()
      ? verification.token
      : null;
  });

  readonly needsPhoneVerification = computed(() => {
    const phone = this.normalizedPhone();
    if (this.phoneVerificationToken()) return false;
    if (this.isGuest()) return true;
    return !this.savedPhones().some((p) => p.verified && p.phone_number === phone);
  });

  readonly phoneVerificationMissing = computed(
    () => this.needsPhoneVerification() && this.verificationCode().length !== 6,
  );

  selectSavedPhone(phone: PhoneNumber): void {
    this.checkoutForm.phone_number().value.set(formatPhoneNumber(phone.phone_number));
  }

  readonly steps: StepInfo[] = [
    { key: 'contact', label: 'საკონტაქტო დეტალები', shortLabel: 'საკონტაქტო' },
    { key: 'delivery', label: 'მიწოდება', shortLabel: 'მიწოდება' },
    { key: 'payment', label: 'გადახდა', shortLabel: 'გადახდა' },
    { key: 'review', label: 'მიმოხილვა', shortLabel: 'მიმოხილვა' },
    { key: 'processing', label: 'დადასტურება', shortLabel: 'დადასტურება' },
  ];

  readonly visibleSteps = this.steps.filter((step) => step.key !== 'processing');

  readonly currentStepIndex = signal(0);
  readonly currentStep = computed(() => this.steps[this.currentStepIndex()].key);
  readonly isFirstStep = computed(() => this.currentStepIndex() === 0);
  readonly isLastStep = computed(() => this.currentStepIndex() === this.steps.length - 1);
  readonly progressPercent = computed(
    () => ((this.currentStepIndex() + 1) / this.steps.length) * 100,
  );

  private readonly initialUserInfo = (() => {
    const user = this.authService.user();
    const fullName = user?.name?.trim() ?? '';
    const [firstName = '', ...rest] = fullName.split(/\s+/);
    return {
      name: firstName,
      surname: rest.join(' '),
      email: user?.email ?? '',
    };
  })();

  private readonly defaultModel: CheckoutFields = {
    customer_type: 'individual',
    individual: {
      name: this.initialUserInfo.name,
      surname: this.initialUserInfo.surname,
    },
    company: {
      organization_type: 'llc',
      organization_name: '',
      organization_code: '',
    },
    email: this.initialUserInfo.email,
    phone_number: '',
    address: '',
    guest_city: '',
    guest_region: '',
    guest_address: '',
    guest_details: '',
    delivery_type: 'delivery',
    delivery_time: '',
    payment_method: '',
    comment: '',
  };

  readonly checkoutModel = signal<CheckoutFields>(this.loadPersistedModel());

  private isNewSession = false;
  private readonly sessionId = this.resolveSessionId();
  private fieldSnapshot = new Map<string, string>();
  private lastCartSnapshot = '';

  private resolveSessionId(): string {
    const generate = () =>
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    if (typeof localStorage === 'undefined') return generate();

    const existing = localStorage.getItem(CHECKOUT_SESSION_KEY);
    if (existing) return existing;

    const id = generate();
    localStorage.setItem(CHECKOUT_SESSION_KEY, id);
    this.isNewSession = true;
    return id;
  }

  private loadPersistedModel(): CheckoutFields {
    if (typeof localStorage === 'undefined') return this.defaultModel;
    try {
      const raw = localStorage.getItem(CHECKOUT_STORAGE_KEY);
      if (!raw) return this.defaultModel;
      const saved = JSON.parse(raw) as Partial<CheckoutFields>;
      return {
        ...this.defaultModel,
        ...saved,
        individual: { ...this.defaultModel.individual, ...saved.individual },
        company: { ...this.defaultModel.company, ...saved.company },
        address: '',
        payment_method: '',
      };
    } catch {
      return this.defaultModel;
    }
  }

  readonly checkoutForm = form(this.checkoutModel, (fieldPath) => {
    required(fieldPath.customer_type, { message: 'პირის არჩევა აუცილებელია' });

    hidden(fieldPath.company, ({ valueOf }) => valueOf(fieldPath.customer_type) === 'individual');
    required(fieldPath.company.organization_name, {
      message: 'ორგანიზაციის სახელი აუცილებელია',
    });
    required(fieldPath.company.organization_code, {
      message: 'საიდენტიფიკაციო კოდი აუცილებელია',
    });

    hidden(fieldPath.individual, ({ valueOf }) => valueOf(fieldPath.customer_type) === 'company');
    required(fieldPath.individual.name, { message: 'სახელი აუცილებელია' });
    required(fieldPath.individual.surname, { message: 'გვარი აუცილებელია' });

    required(fieldPath.email, { message: 'ელ. ფოსტა აუცილებელია' });
    email(fieldPath.email, { message: 'შეიყვანეთ სწორი ელ. ფოსტა' });
    required(fieldPath.phone_number, {
      message: 'ტელეფონის ნომერი აუცილებელია',
    });
    validate(fieldPath.phone_number, ({ value }) =>
      !value() || isValidPhoneNumber(value())
        ? undefined
        : { kind: 'phone', message: 'შეიყვანეთ სწორი მობილურის ნომერი (5XXXXXXXX)' },
    );
    hidden(
      fieldPath.address,
      ({ valueOf }) => valueOf(fieldPath.delivery_type) === 'pickup' || this.isGuest(),
    );
    required(fieldPath.address, { message: 'მისამართი აუცილებელია' });

    hidden(
      fieldPath.guest_city,
      ({ valueOf }) => valueOf(fieldPath.delivery_type) === 'pickup' || !this.isGuest(),
    );
    required(fieldPath.guest_city, { message: 'ქალაქი აუცილებელია' });

    hidden(
      fieldPath.guest_region,
      ({ valueOf }) =>
        valueOf(fieldPath.delivery_type) === 'pickup' ||
        !this.isGuest() ||
        valueOf(fieldPath.guest_city) !== 'tbilisi',
    );
    required(fieldPath.guest_region, { message: 'რაიონი აუცილებელია' });

    hidden(
      fieldPath.guest_address,
      ({ valueOf }) => valueOf(fieldPath.delivery_type) === 'pickup' || !this.isGuest(),
    );
    required(fieldPath.guest_address, { message: 'მისამართი აუცილებელია' });

    hidden(fieldPath.delivery_time, ({ valueOf }) => valueOf(fieldPath.delivery_type) === 'pickup');
    required(fieldPath.delivery_time, { message: 'მიწოდების დრო აუცილებელია' });

    required(fieldPath.payment_method, { message: 'გადახდის მეთოდის არჩევა აუცილებელია' });
  });

  constructor() {
    afterNextRender(() => {
      if (this.cartService.items().length === 0 || this.cartService.hasUnconfiguredCables()) {
        this.router.navigate(['/cart']);
      }
    });

    if (this.isNewSession) {
      this.emit('session_start');
    }
    this.fieldSnapshot = this.flattenModel(this.checkoutModel());

    effect(() => {
      this.currentStepIndex();
      untracked(() => this.emit('step_view'));
    });

    effect(() => {
      if (!this.sameDayAvailable() && this.checkoutForm.delivery_time().value() === 'same_day') {
        this.checkoutForm.delivery_time().value.set('');
      }
    });

    effect(() => {
      if (
        !this.cashOnDeliveryAvailable() &&
        this.checkoutForm.payment_method().value() === 'cash_on_delivery'
      ) {
        this.checkoutForm.payment_method().value.set('');
      }
    });

    effect(() => {
      if (
        this.checkoutForm.guest_city().value() !== 'tbilisi' &&
        this.checkoutForm.guest_region().value()
      ) {
        this.checkoutForm.guest_region().value.set('');
      }
    });

    effect(() => {
      this.normalizedPhone();
      untracked(() => {
        this.verificationCode.set('');
        this.verificationCodeSent.set(false);
      });
    });

    effect(() => {
      const cart = this.cartItems();
      const serialized = JSON.stringify(cart);
      if (serialized === this.lastCartSnapshot) return;
      this.lastCartSnapshot = serialized;
      untracked(() => this.emit('cart_snapshot', { cart }));
    });

    effect(() => {
      const { payment_method, ...model } = this.checkoutModel();
      if (typeof localStorage === 'undefined') return;
      try {
        localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(model));
      } catch {
        // ignore
      }
    });

    effect(() => {
      if (this.currentStep() === 'processing' && !this.checkoutLoading()) {
        this.handleCheckout();
      }
    });

    effect(() => {
      if (!this.scrollPending()) return;
      const els = this.errorElements();
      if (els.length === 0) return;
      const el = els[0].nativeElement;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const focusable = el.matches('input, textarea, button')
        ? el
        : el.querySelector<HTMLElement>('input, textarea, button');
      focusable?.focus({ preventScroll: true });
      this.scrollPending.set(false);
    });

    if (this.isGuest()) {
      this.loading.update((state) => ({ ...state, addresses: false }));
    } else {
      this.addressService
        .getAddresses()
        .pipe(
          takeUntilDestroyed(),
          catchError(() => {
            this.toastService.add('შეცდომა', 'მისამართების ჩატვირთვა ვერ მოხერხდა', 5000, 'error');
            return of([]);
          }),
        )
        .subscribe((addresses) => {
          this.addresses.set(addresses);
          this.loading.update((state) => ({ ...state, addresses: false }));
          if (addresses.length > 0 && !this.checkoutForm.address().value()) {
            const id = String(addresses[0].id);
            this.checkoutForm.address().value.set(id);
            this.fieldSnapshot.set('address', id);
          }
        });

      this.phoneNumberService
        .getPhoneNumbers()
        .pipe(
          takeUntilDestroyed(),
          catchError(() => of([])),
        )
        .subscribe((phones) => {
          this.savedPhones.set(phones);
          const preferred = phones.find((p) => p.verified) ?? phones[0];
          if (preferred && !this.checkoutForm.phone_number().value()) {
            this.selectSavedPhone(preferred);
            this.fieldSnapshot.set('phone_number', this.checkoutModel().phone_number);
          }
        });
    }
  }

  handleCheckout(event?: Event): void {
    event?.preventDefault();
    this.submitted.set(true);

    if (this.checkoutForm().invalid() || this.needsPhoneVerification()) {
      this.goToFirstInvalidStep();
      this.scrollPending.set(true);
      return;
    }

    if (this.cartService.items().length === 0) {
      this.toastService.add('კალათა ცარიელია', 'გთხოვთ დაამატოთ ნივთები კალათაში', 5000, 'error');
      return;
    }

    submit(this.checkoutForm, async () => {
      this.dispatchCheckout();
      return [];
    });
  }

  goNext(): void {
    if (this.isLastStep()) {
      this.handleCheckout();
      return;
    }
    this.submitted.set(true);
    if (!this.isCurrentStepValid()) {
      this.scrollPending.set(true);
      return;
    }
    if (this.currentStep() === 'contact' && this.needsPhoneVerification()) {
      this.verifyPhone(() => this.goNext());
      return;
    }
    this.submitted.set(false);
    this.currentStepIndex.update((i) => Math.min(i + 1, this.steps.length - 1));
    this.scrollToTop();
  }

  goBack(): void {
    if (this.isFirstStep()) return;
    if (this.currentStep() === 'processing') return;
    this.currentStepIndex.update((i) => Math.max(i - 1, 0));
    this.scrollToTop();
  }

  goToStep(index: number): void {
    if (index === this.currentStepIndex()) return;
    if (index < this.currentStepIndex()) {
      this.currentStepIndex.set(index);
      this.scrollToTop();
      return;
    }
    for (let i = this.currentStepIndex(); i < index; i++) {
      this.submitted.set(true);
      if (!this.isStepValid(this.steps[i].key)) {
        this.scrollPending.set(true);
        return;
      }
      if (this.steps[i].key === 'contact' && this.needsPhoneVerification()) {
        this.verifyPhone(() => this.goToStep(index));
        return;
      }
    }
    this.submitted.set(false);
    this.currentStepIndex.set(index);
    this.scrollToTop();
  }

  private verifyPhone(onVerified: () => void): void {
    const phone = this.normalizedPhone();
    if (!phone || this.phoneVerifying()) return;

    const code = Number(this.verificationCode());
    const verification$: Observable<unknown> = this.isGuest()
      ? this.phoneNumberService
          .verifyCode(phone, code)
          .pipe(
            tap(({ verification_token }) =>
              this.phoneVerification.set({ phone, token: verification_token }),
            ),
          )
      : this.phoneNumberService
          .verifyPhoneNumber(phone, code)
          .pipe(
            tap((saved) =>
              this.savedPhones.update((phones) =>
                phones.some((p) => p.id === saved.id)
                  ? phones.map((p) => (p.id === saved.id ? saved : p))
                  : [...phones, saved],
              ),
            ),
          );

    this.phoneVerifying.set(true);
    verification$.subscribe({
      next: () => {
        this.phoneVerifying.set(false);
        onVerified();
      },
      error: (error: HttpErrorResponse) => {
        this.phoneVerifying.set(false);
        this.verificationCode.set('');
        if (error.status === 429) this.verificationCodeSent.set(false);
        const message = error?.error?.message || 'კოდის დადასტურება ვერ მოხერხდა';
        this.toastService.add('შეცდომა', message, 5000, 'error');
      },
    });
  }

  private scrollToTop(): void {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private isCurrentStepValid(): boolean {
    return this.isStepValid(this.currentStep());
  }

  private isStepValid(step: StepKey): boolean {
    switch (step) {
      case 'contact':
        return !this.hasContactErrors();
      case 'delivery':
        return !this.hasDeliveryErrors();
      case 'payment':
        return !this.checkoutForm.payment_method().invalid();
      case 'review':
      case 'processing':
        return !this.checkoutForm().invalid() && !this.phoneVerificationMissing();
    }
  }

  private goToFirstInvalidStep(): void {
    if (this.hasContactErrors() || this.needsPhoneVerification()) {
      this.currentStepIndex.set(0);
      return;
    }
    if (this.hasDeliveryErrors()) {
      this.currentStepIndex.set(1);
      return;
    }
    if (this.checkoutForm.payment_method().invalid()) {
      this.currentStepIndex.set(2);
      return;
    }
  }

  private dispatchCheckout(): void {
    const model = this.checkoutModel();
    const paymentMethod = model.payment_method;
    if (!paymentMethod) return;
    const isIndividual = model.customer_type === 'individual';
    const guest = this.isGuest();
    const selectedAddress = guest
      ? null
      : this.addresses().find((a) => String(a.id) === model.address);

    const resolvedAddress = guest ? model.guest_address : (selectedAddress?.address ?? '');
    const resolvedCity = guest ? model.guest_city : (selectedAddress?.city ?? '');
    const resolvedRegion = guest ? model.guest_region : (selectedAddress?.region ?? '');
    const resolvedDetails = guest ? model.guest_details : (selectedAddress?.details ?? '');
    const phoneNumber = this.normalizedPhone() ?? model.phone_number;
    const verificationToken = this.phoneVerificationToken();
    const referralCode = this.appliedReferral()?.code;

    this.checkoutLoading.set(true);

    this.uploadCommentImages()
      .pipe(
        switchMap((imageUuids) => {
          const request: CheckoutRequest = {
            customer_type: model.customer_type,
            ...(isIndividual
              ? { name: model.individual.name, surname: model.individual.surname }
              : {
                  organization_type: model.company.organization_type,
                  organization_name: model.company.organization_name,
                  organization_code: model.company.organization_code,
                }),
            email: model.email,
            phone_number: phoneNumber,
            ...(verificationToken ? { phone_verification_token: verificationToken } : {}),
            address: resolvedAddress,
            city: resolvedCity,
            ...(resolvedRegion ? { region: resolvedRegion } : {}),
            details: resolvedDetails,
            delivery_type: model.delivery_type,
            delivery_time: model.delivery_time,
            payment_method: paymentMethod,
            ...(model.comment ? { comment: model.comment } : {}),
            ...(imageUuids.length > 0 ? { comment_image_uuids: imageUuids } : {}),
            ...(referralCode ? { referral_code: referralCode } : {}),
            items: this.cartItems(),
          };
          return this.orderService.checkout(request);
        }),
        catchError((error) => {
          const message = error?.error?.message || 'შეკვეთის გაფორმება ვერ მოხერხდა';
          this.toastService.add('შეცდომა', message, 5000, 'error');
          if (error?.error?.code === 'phone_verification_required') {
            this.phoneVerification.set(null);
            this.verificationCode.set('');
            this.verificationCodeSent.set(false);
            this.currentStepIndex.set(0);
          } else {
            this.currentStepIndex.set(3);
            if (error?.error?.code === 'referral_invalid') this.referralQuote.reload();
          }
          this.checkoutLoading.set(false);
          return EMPTY;
        }),
      )
      .subscribe((response) => {
        this.emit('purchase', { order_id: response.order_id });
        this.referralCodeService.clear();
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(CHECKOUT_STORAGE_KEY);
          localStorage.removeItem(CHECKOUT_SESSION_KEY);
        }
        if (guest && typeof localStorage !== 'undefined') {
          try {
            const stored = JSON.parse(localStorage.getItem('guest_orders') ?? '[]');
            const ids: string[] = Array.isArray(stored) ? stored : [];
            if (response.order_id && !ids.includes(response.order_id)) {
              ids.unshift(response.order_id);
              localStorage.setItem('guest_orders', JSON.stringify(ids.slice(0, 50)));
            }
          } catch {
            localStorage.setItem('guest_orders', JSON.stringify([response.order_id]));
          }
        }
        if (response.checkout_url) {
          window.location.href = response.checkout_url;
          return;
        }
        this.cartService.clearCart();
        this.router.navigate(['/checkout/result']);
      });
  }

  private hasContactErrors(): boolean {
    const f = this.checkoutForm;
    const isIndividual = f.customer_type().value() === 'individual';
    const isCompany = f.customer_type().value() === 'company';
    return (
      f.email().invalid() ||
      f.phone_number().invalid() ||
      this.phoneVerificationMissing() ||
      (isIndividual && (f.individual.name().invalid() || f.individual.surname().invalid())) ||
      (isCompany &&
        (f.company.organization_name().invalid() || f.company.organization_code().invalid()))
    );
  }

  private hasDeliveryErrors(): boolean {
    const f = this.checkoutForm;
    if (f.delivery_type().value() === 'pickup') return false;
    if (f.delivery_time().invalid()) return true;
    if (this.isGuest()) {
      return (
        f.guest_city().invalid() ||
        f.guest_region().invalid() ||
        f.guest_address().invalid()
      );
    }
    return f.address().invalid();
  }

  onAddressSaved(address: AddressData) {
    const existing = this.addresses().find((a) => a.id === address.id);
    if (existing) {
      this.addresses.update((addrs) => addrs.map((a) => (a.id === address.id ? address : a)));
    } else {
      this.addresses.set([...this.addresses(), address]);
    }
    this.checkoutForm.address().value.set(String(address.id));
  }

  readonly isAddressDeleteModalOpen = signal(false);
  readonly deletingAddress = signal<AddressData | null>(null);

  openDeleteModal(address: AddressData) {
    this.deletingAddress.set(address);
    this.isAddressDeleteModalOpen.set(true);
  }

  closeAddressDeleteModal() {
    this.isAddressDeleteModalOpen.set(false);
    this.deletingAddress.set(null);
  }

  confirmAddressDelete() {
    const address = this.deletingAddress();
    if (!address?.id) return;

    this.addressService.deleteAddress(address.id).subscribe({
      next: () => {
        this.toastService.add('წარმატებული', 'მისამართი წარმატებით წაიშალა', 3000, 'success');
        this.addresses.update((addrs) => addrs.filter((a) => a.id !== address.id));
        if (this.checkoutForm.address().value() === String(address.id)) {
          const next = this.addresses()[0];
          this.checkoutForm.address().value.set(next ? String(next.id) : '');
        }
        this.closeAddressDeleteModal();
      },
      error: () => {
        this.toastService.add('შეცდომა', 'მისამართის წაშლა ვერ მოხერხდა', 5000, 'error');
        this.closeAddressDeleteModal();
      },
    });
  }

  onCommentImagesPicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) this.addCommentImages(Array.from(input.files));
    input.value = '';
  }

  private async addCommentImages(files: File[]): Promise<void> {
    for (const file of files) {
      if (this.commentImages().length >= MAX_COMMENT_IMAGES) {
        this.toastService.add(
          'შეცდომა',
          `მაქსიმუმ ${MAX_COMMENT_IMAGES} სურათის ატვირთვაა შესაძლებელი`,
          3000,
          'error',
        );
        break;
      }

      if (!COMMENT_IMAGE_TYPES.includes(file.type)) {
        this.toastService.add(
          'შეცდომა',
          `მხოლოდ სურათებია დაშვებული: ${file.name}`,
          3000,
          'error',
        );
        continue;
      }

      let finalFile = file;
      try {
        finalFile = await this.compressImageService.compressImage(
          file,
          0.7,
          2000,
          2000,
          'image/webp',
        );
      } catch {
        this.toastService.add('შეცდომა', 'სურათის შეკუმშვა ვერ მოხერხდა', 3000, 'error');
        continue;
      }

      this.commentImages.update((images) => [
        ...images,
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
          file: finalFile,
          previewUrl: URL.createObjectURL(finalFile),
        },
      ]);
    }
  }

  removeCommentImage(id: string): void {
    const item = this.commentImages().find((image) => image.id === id);
    if (item) URL.revokeObjectURL(item.previewUrl);
    this.commentImages.update((images) => images.filter((image) => image.id !== id));
  }

  private uploadCommentImages(): Observable<string[]> {
    const images = this.commentImages();
    if (images.length === 0) return of([]);

    return this.orderService
      .getCommentImagePresignedUrls(images.map((image) => ({ content_type: image.file.type })))
      .pipe(
        mergeMap((res) =>
          forkJoin(
            res.images.map((entry, idx) =>
              this.orderService
                .uploadToS3(entry.upload_url, images[idx].file)
                .pipe(switchMap(() => of(entry.image_uuid))),
            ),
          ),
        ),
      );
  }

  onFieldBlur(): void {
    const next = this.flattenModel(this.checkoutModel());
    for (const [field, value] of next) {
      if (this.fieldSnapshot.get(field) !== value) {
        this.emit('field_change', { field, value });
      }
    }
    this.fieldSnapshot = next;
  }

  private flattenModel(model: CheckoutFields): Map<string, string> {
    const entries = new Map<string, string>([
      ['customer_type', model.customer_type],
      ['individual.name', model.individual.name],
      ['individual.surname', model.individual.surname],
      ['company.organization_type', model.company.organization_type],
      ['company.organization_name', model.company.organization_name],
      ['company.organization_code', model.company.organization_code],
      ['email', model.email],
      ['phone_number', model.phone_number],
      ['address', model.address],
      ['guest_city', model.guest_city],
      ['guest_region', model.guest_region],
      ['guest_address', model.guest_address],
      ['guest_details', model.guest_details],
      ['delivery_type', model.delivery_type],
      ['delivery_time', model.delivery_time],
      ['payment_method', model.payment_method],
      ['comment', model.comment],
    ]);
    return entries;
  }

  private readonly cartItems = computed<CheckoutCartItem[]>(() =>
    this.cartService.items().map((item) => ({
      product_id: item.product.id,
      name: item.product.name,
      image_uuid: item.selectedImageId,
      image_extension: item.selectedImageExtension,
      quantity: item.quantity,
      color: item.selectedColor,
      ...(item.cableConfig
        ? {
            cable_config: {
              watts: item.cableConfig.watts,
              length_cm: item.cableConfig.lengthCm,
            },
          }
        : {}),
      ...(item.combo
        ? { combo: { offer_id: item.combo.offerId, group: item.combo.group } }
        : {}),
    })),
  );

  private emit(
    type: CheckoutAnalyticsEvent['type'],
    extra: Partial<Pick<CheckoutAnalyticsEvent, 'field' | 'value' | 'order_id' | 'cart'>> = {},
  ): void {
    this.analytics.send({
      session_id: this.sessionId,
      type,
      step: this.currentStep(),
      step_index: this.currentStepIndex(),
      is_guest: this.isGuest(),
      timestamp: Date.now(),
      ...extra,
    });
  }
}
