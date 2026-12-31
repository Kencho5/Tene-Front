import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { of, switchMap, timer } from 'rxjs';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import {
  PartnerDraftLine,
  PartnerOrderCustomer,
  PartnerOrderRequest,
  PartnerQuoteRequest,
} from '@core/interfaces/partner.interface';
import { PartnerDraftService } from '@core/services/partner/partner-draft.service';
import { PartnerService } from '@core/services/partner/partner.service';
import { ToastService } from '@core/services/toast.service';
import { georgianCities } from '@shared/components/address-form-modal/georgian-cities';
import { TBILISI_REGIONS, isSameDayPaused } from '@pages/checkout/checkout.config';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { blankToNull, errorMessage, formatMoney } from '@utils/companies';
import { organizationTypes } from '@utils/organizationTypes';
import { getProductImageUrl } from '@utils/product-image-url';

interface RecipientModel {
  customer_type: 'individual' | 'company';
  name: string;
  surname: string;
  organization_type: string;
  organization_name: string;
  organization_code: string;
  phone_number: string;
  secondary_phone_number: string;
  email: string;
  city: string;
  region: string;
  address: string;
  details: string;
  delivery_time: string;
  comment: string;
  external_order_id: string;
}

const EMPTY_RECIPIENT: RecipientModel = {
  customer_type: 'individual',
  name: '',
  surname: '',
  organization_type: 'llc',
  organization_name: '',
  organization_code: '',
  phone_number: '',
  secondary_phone_number: '',
  email: '',
  city: '',
  region: '',
  address: '',
  details: '',
  delivery_time: 'next_day',
  comment: '',
  external_order_id: '',
};

@Component({
  selector: 'app-partner-order-form',
  imports: [
    RouterLink,
    FormField,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmTextareaImports,
    HlmToggleGroupImports,
  ],
  templateUrl: './partner-order-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerOrderFormComponent {
  private readonly router = inject(Router);
  private readonly partnerService = inject(PartnerService);
  private readonly toastService = inject(ToastService);
  readonly draft = inject(PartnerDraftService);

  readonly formatMoney = formatMoney;
  readonly cityOptions = georgianCities;
  readonly regionOptions = TBILISI_REGIONS;
  readonly sameDayPaused = isSameDayPaused();
  readonly organizationTypes = organizationTypes;
  readonly customerTypes: ComboboxItems[] = [
    { value: 'individual', label: 'ფიზიკური პირი' },
    { value: 'company', label: 'იურიდიული პირი' },
  ];
  readonly cityToString = (value: string) => this.label(this.cityOptions, value);
  readonly regionToString = (value: string) => this.label(this.regionOptions, value);
  readonly orgTypeToString = (value: string) => this.label(this.organizationTypes, value);

  readonly submitted = signal(false);
  readonly isSaving = signal(false);

  readonly model = signal<RecipientModel>({ ...EMPTY_RECIPIENT });
  readonly recipientForm = form(this.model);

  readonly lines = this.draft.lines;
  readonly isTbilisi = computed(() => this.model().city === 'tbilisi');

  readonly quoteRequest = computed<PartnerQuoteRequest | undefined>(() => {
    const lines = this.lines();
    if (lines.length === 0 || lines.some((line) => line.colors.length > 1 && !line.color)) {
      return undefined;
    }
    const recipient = this.model();
    return {
      delivery_type: 'delivery',
      delivery_time: this.isTbilisi() ? recipient.delivery_time : 'next_day',
      city: recipient.city || 'tbilisi',
      region: this.isTbilisi() ? recipient.region || null : null,
      items: lines.map((line) => this.toItemRequest(line)),
    };
  });

  readonly quoteResource = rxResource({
    params: () => this.quoteRequest(),
    stream: ({ params }) =>
      timer(350).pipe(switchMap(() => (params ? this.partnerService.quote(params) : of(undefined)))),
  });

  readonly quote = computed(() => (this.quoteResource.hasValue() ? this.quoteResource.value() : undefined));

  readonly quoteError = computed(() => {
    const error = this.quoteResource.error();
    return error ? errorMessage(error, 'ფასის გამოთვლა ვერ მოხერხდა') : null;
  });

  readonly errors = computed(() => {
    const m = this.model();
    const errors: Partial<Record<keyof RecipientModel, string>> = {};
    if (m.customer_type === 'individual') {
      if (!m.name.trim()) errors.name = 'სახელი აუცილებელია';
      if (!m.surname.trim()) errors.surname = 'გვარი აუცილებელია';
    } else {
      if (!m.organization_name.trim()) errors.organization_name = 'დასახელება აუცილებელია';
      if (!m.organization_code.trim()) errors.organization_code = 'საიდენტიფიკაციო კოდი აუცილებელია';
    }
    if (m.phone_number.replace(/\D/g, '').length < 9) errors.phone_number = 'მიუთითეთ სწორი ნომერი';
    if (m.email.trim() && !m.email.includes('@')) errors.email = 'არასწორი ელფოსტა';
    if (!m.city) errors.city = 'ქალაქი აუცილებელია';
    if (m.city === 'tbilisi' && !m.region) errors.region = 'რაიონი აუცილებელია';
    if (!m.address.trim()) errors.address = 'მისამართი აუცილებელია';
    return errors;
  });

  imageUrl(line: PartnerDraftLine): string | null {
    return line.image_uuid && line.image_extension
      ? getProductImageUrl(line.product_id, line.image_uuid, line.image_extension)
      : null;
  }

  quoteLine(index: number) {
    return this.quote()?.lines[index];
  }

  setQuantity(index: number, value: string): void {
    const quantity = Math.max(1, Math.floor(Number(value) || 1));
    this.draft.update(index, { quantity });
  }

  setSalePrice(index: number, value: string): void {
    this.draft.update(index, { sale_price: value.replace(',', '.').trim() });
  }

  setColor(index: number, color: string | null | undefined): void {
    if (color) this.draft.update(index, { color });
  }

  setCustomerType(value: unknown): void {
    if (value === 'individual' || value === 'company') {
      this.recipientForm.customer_type().value.set(value);
    }
  }

  setCity(value: string | null | undefined): void {
    this.model.update((m) => ({
      ...m,
      city: value ?? '',
      region: value === 'tbilisi' ? m.region : '',
      delivery_time: value === 'tbilisi' ? m.delivery_time : 'next_day',
    }));
  }

  setRegion(value: string | null | undefined): void {
    this.recipientForm.region().value.set(value ?? '');
  }

  setOrgType(value: string | null | undefined): void {
    if (value) this.recipientForm.organization_type().value.set(value);
  }

  setDeliveryTime(value: unknown): void {
    if (value === 'next_day' || value === 'same_day') {
      this.recipientForm.delivery_time().value.set(value);
    }
  }

  submit(event?: Event): void {
    event?.preventDefault();
    this.submitted.set(true);

    const lines = this.lines();
    if (lines.length === 0) {
      this.toastService.add('შეცდომა', 'დაამატეთ მინიმუმ ერთი პროდუქტი', 4000, 'error');
      return;
    }
    if (lines.some((line) => line.colors.length > 1 && !line.color)) {
      this.toastService.add('შეცდომა', 'აირჩიეთ ფერი ყველა პროდუქტისთვის', 4000, 'error');
      return;
    }
    const firstError = Object.values(this.errors())[0];
    if (firstError) {
      this.toastService.add('შეცდომა', firstError, 4000, 'error');
      return;
    }
    if (this.quoteError()) {
      this.toastService.add('შეცდომა', this.quoteError()!, 5000, 'error');
      return;
    }

    this.isSaving.set(true);
    this.partnerService.createOrder(this.buildRequest()).subscribe({
      next: (response) => {
        this.isSaving.set(false);
        this.draft.clear();
        this.model.set({ ...EMPTY_RECIPIENT });
        this.partnerService.profileResource.reload();
        this.toastService.add('წარმატება', `შეკვეთა #${response.order_id} გაფორმდა`, 4000, 'success');
        this.router.navigate(['/partner/orders', response.order_id]);
      },
      error: (error) => {
        this.isSaving.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'შეკვეთის გაფორმება ვერ მოხერხდა'), 6000, 'error');
      },
    });
  }

  private buildRequest(): PartnerOrderRequest {
    const m = this.model();
    const customer: PartnerOrderCustomer =
      m.customer_type === 'individual'
        ? { customer_type: 'individual', name: m.name.trim(), surname: m.surname.trim() }
        : {
            customer_type: 'company',
            organization_type: m.organization_type,
            organization_name: m.organization_name.trim(),
            organization_code: m.organization_code.trim(),
          };

    return {
      ...customer,
      delivery_type: 'delivery',
      delivery_time: this.isTbilisi() ? m.delivery_time : 'next_day',
      city: m.city,
      region: this.isTbilisi() ? m.region : null,
      email: blankToNull(m.email),
      phone_number: m.phone_number.trim(),
      secondary_phone_number: blankToNull(m.secondary_phone_number),
      address: m.address.trim(),
      details: blankToNull(m.details),
      comment: blankToNull(m.comment),
      external_order_id: blankToNull(m.external_order_id),
      items: this.lines().map((line) => this.toItemRequest(line)),
    };
  }

  private toItemRequest(line: PartnerDraftLine) {
    const salePrice = Number(line.sale_price);
    return {
      product_id: line.product_id,
      color: line.color,
      quantity: line.quantity,
      sale_price: line.sale_price && Number.isFinite(salePrice) ? salePrice : null,
    };
  }

  private label(items: readonly ComboboxItems[], value: string): string {
    return items.find((item) => item.value === value)?.label ?? '';
  }
}
