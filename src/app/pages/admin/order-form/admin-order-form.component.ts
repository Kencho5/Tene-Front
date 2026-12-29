import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucideClock,
  lucidePackage,
  lucidePlus,
  lucideTrash2,
  lucideX,
} from '@ng-icons/lucide';
import { HlmCalendarImports } from '@spartan-ng/helm/calendar';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { BrnAutocomplete } from '@spartan-ng/brain/autocomplete';
import { ActivatedRoute, Router } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, required } from '@angular/forms/signals';
import { catchError, of } from 'rxjs';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import {
  CreateOrderItem,
  CreateOrderRequest,
  FulfillmentMethod,
  OrderFormFields,
  OrderItemFields,
} from '@core/interfaces/admin/orders.interface';
import {
  Order,
  ProductResponse,
  ProductSearchResponse,
} from '@core/interfaces/products.interface';
import { AdminService } from '@core/services/admin/admin.service';
import { ToastService } from '@core/services/toast.service';
import { HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { SharedModule } from '@shared/shared.module';
import { colorLabels } from '@utils/colors';
import { organizationTypes } from '@utils/organizationTypes';
import { getProductImageUrl } from '@utils/product-image-url';
import { calculateDiscount } from '@utils/discountedPrice';
import { TBILISI_REGIONS } from '../../checkout/checkout.config';

const EMPTY_SEARCH: ProductSearchResponse = { products: [], total: 0, limit: 0, offset: 0 };

@Component({
  selector: 'app-admin-order-form',
  imports: [
    SharedModule,
    FormField,
    NgIcon,
    HlmAutocompleteImports,
    HlmButtonImports,
    HlmCalendarImports,
    HlmCheckboxImports,
    HlmPopoverImports,
    HlmComboboxImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmToggleGroupImports,
  ],
  providers: [provideIcons({ lucideCalendar, lucideClock, lucidePackage, lucidePlus, lucideTrash2, lucideX })],
  templateUrl: './admin-order-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminOrderFormComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);
  private searchTimer?: number;

  readonly organizationTypes = organizationTypes;
  readonly regionOptions = TBILISI_REGIONS;

  readonly colorOptions: ComboboxItems[] = Object.entries(colorLabels).map(([value, label]) => ({
    label,
    value,
  }));

  readonly statusOptions: ComboboxItems[] = [
    { label: 'შექმნილი', value: 'created' },
    { label: 'დადასტურებული', value: 'approved' },
    { label: 'მოლოდინში', value: 'pending' },
    { label: 'მუშავდება', value: 'processing' },
    { label: 'მომზადებულია', value: 'prepared' },
    { label: 'საახალწლო დასვენება', value: 'holiday_delay' },
    { label: 'გაგზავნილია', value: 'shipped' },
    { label: 'გაგზავნილია (ლოკაცია) - დღესვე', value: 'shipped_location_same_day' },
    { label: 'გაგზავნილია (ლოკაცია) - მომდევნო სამუშაო დღე', value: 'shipped_location_next_day' },
    { label: 'გაგზავნილია ლოკაცია (რუსთავი-ფონიჭალა)', value: 'shipped_location_rustavi_ponichala' },
    { label: 'გაგზავნილია (ონვეი)', value: 'shipped_onway' },
    { label: 'გაგზავნილია-იმავე დღე', value: 'shipped_same_day' },
    { label: 'გაგზავნილია-1 საათში', value: 'shipped_one_hour' },
    { label: 'ადგილიდან გაყიდვა', value: 'sold_on_site' },
    { label: 'FINA-ში გატარებულია', value: 'finance_cleared' },
    { label: 'თანხა დაბრუნებულია', value: 'refunded' },
    { label: 'თანხა დაბრუნებულია ნაწილობრივ', value: 'partially_refunded' },
    { label: 'გატანა', value: 'taken_out' },
  ];

  readonly paymentMethodOptions: ComboboxItems[] = [
    { label: 'POS — BOG', value: 'pos_bog' },
    { label: 'POS — TBC', value: 'pos_tbc' },
    { label: 'POS — Liberty', value: 'pos_liberty' },
    { label: 'განვადება — TBC', value: 'installment_tbc' },
    { label: 'განვადება — BOG', value: 'installment_bog' },
    { label: 'განვადება — Credo', value: 'installment_credo' },
    { label: 'ნაწილ-ნაწილ — BOG', value: 'part_by_part_bog' },
    { label: 'ნაღდი', value: 'cash' },
    { label: 'ჩარიცხვა — საქართველოს ბანკი', value: 'transfer_bog' },
    { label: 'ჩარიცხვა — თიბისი', value: 'transfer_tbc' },
    { label: 'ჩარიცხვა — extra.ge', value: 'transfer_extra' },
    { label: 'კურიერთან გადახდა', value: 'cash_on_delivery' },
    { label: 'კონსიგნაცია', value: 'consignment' },
    { label: 'საჩუქარი', value: 'gift' },
    { label: 'no', value: 'no' },
  ];

  readonly exchangePaymentMethodOptions: ComboboxItems[] = this.paymentMethodOptions.filter(
    (option) => option.value === 'cash_on_delivery',
  );

  readonly fulfillmentMethodOptions: ComboboxItems[] = [
    { label: 'ადგილიდან გაყიდვა', value: 'store_pickup' },
    { label: 'საკურიერო მომსახურება', value: 'courier' },
  ];

  readonly customerTypeOptions: ComboboxItems[] = [
    { label: 'ფიზიკური პირი', value: 'individual' },
    { label: 'იურიდიული პირი', value: 'company' },
  ];

  readonly deliveryTypeOptions: ComboboxItems[] = [
    { label: 'მიტანა', value: 'delivery' },
    { label: 'გატანა', value: 'pickup' },
  ];

  readonly deliveryTimeOptions: ComboboxItems[] = [
    { label: 'იმავე დღეს', value: 'same_day' },
    { label: 'მეორე დღეს', value: 'next_day' },
  ];

  readonly organizationTypeToString = (value: string) =>
    this.itemLabel(this.organizationTypes, value);
  readonly regionToString = (value: string) => this.itemLabel(this.regionOptions, value);
  readonly colorToString = (value: string) => this.itemLabel(this.colorOptions, value);
  readonly statusToString = (value: string) => this.itemLabel(this.statusOptions, value);
  readonly paymentMethodToString = (value: string) =>
    this.itemLabel(this.paymentMethodOptions, value);
  readonly productToString = (product: ProductResponse) => product?.data.name ?? '';

  itemLabel(items: readonly ComboboxItems[], value: string): string {
    return items.find((item) => item.value === value)?.label ?? '';
  }

  private readonly defaultModel: OrderFormFields = {
    status: 'created',
    customer_type: 'individual',
    customer_name: '',
    customer_surname: '',
    organization_type: 'llc',
    organization_name: '',
    organization_code: '',
    email: '',
    phone_number: '',
    secondary_phone_number: '',
    city: '',
    region: '',
    address: '',
    details: '',
    delivery_type: 'delivery',
    delivery_time: '',
    delivery_price: '',
    comment: '',
    amount: '',
    payment_method: 'pos_bog',
    fulfillment_method: 'store_pickup',
    personal_number: '',
    source_comment: '',
    is_installment_sale: false,
    is_product_exchange: false,
    created_at: '',
  };

  readonly orderModel = signal<OrderFormFields>(structuredClone(this.defaultModel));

  readonly orderForm = form(this.orderModel, (fieldPath) => {
    required(fieldPath.status, { message: 'აირჩიეთ სტატუსი' });
    required(fieldPath.payment_method, {
      message: 'აირჩიეთ გადახდის ფორმა',
      when: ({ valueOf }) => !valueOf(fieldPath.is_product_exchange),
    });
    required(fieldPath.fulfillment_method, { message: 'აირჩიეთ ჩაბარების მეთოდი' });
    required(fieldPath.customer_type, { message: 'აირჩიეთ პირის ტიპი' });
    required(fieldPath.phone_number, { message: 'ტელეფონის ნომერი აუცილებელია' });
    required(fieldPath.delivery_type, { message: 'აირჩიეთ მიწოდების ტიპი' });
    required(fieldPath.delivery_time, {
      message: 'აირჩიეთ მიწოდების დრო',
      when: ({ valueOf }) => valueOf(fieldPath.delivery_type) === 'delivery',
    });
  });

  readonly submitted = signal(false);
  readonly isLoading = signal(false);
  readonly items = signal<OrderItemFields[]>([]);

  readonly orderId = Number(this.route.snapshot.paramMap.get('id')) || null;
  readonly isEdit = this.orderId !== null;
  readonly isFetching = signal(this.isEdit);

  readonly isCompany = computed(() => this.orderModel().customer_type === 'company');
  readonly isDelivery = computed(() => this.orderModel().delivery_type === 'delivery');

  readonly searchQuery = signal('');
  readonly searchTerm = signal('');
  private readonly productAutocomplete = viewChild(BrnAutocomplete);

  readonly searchResource = rxResource({
    defaultValue: EMPTY_SEARCH,
    params: () => this.searchTerm(),
    stream: ({ params }) => {
      if (!params) return of(EMPTY_SEARCH);
      return this.adminService.searchProduct(
        `query=${encodeURIComponent(params)}&limit=10`,
      );
    },
  });

  readonly searchResults = computed<ProductResponse[]>(
    () => this.searchResource.value()?.products ?? [],
  );

  readonly itemsTotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.price * item.quantity, 0),
  );

  readonly deliveryPrice = computed(() => {
    if (!this.isDelivery()) return 0;
    const price = Number(this.orderModel().delivery_price.trim());
    return isNaN(price) || price < 0 ? 0 : price;
  });

  readonly today = new Date();
  readonly createdDateOpen = signal(false);

  readonly createdDate = computed(() => {
    const value = this.orderModel().created_at;
    return value ? new Date(`${value.slice(0, 10)}T00:00:00`) : undefined;
  });

  readonly createdTime = computed(() => this.orderModel().created_at.slice(11, 16));

  readonly createdDateLabel = computed(() => {
    const date = this.createdDate();
    if (!date) return 'აირჩიეთ თარიღი';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  });

  onCreatedDateChange(date: Date | undefined): void {
    this.createdDateOpen.set(false);
    if (!date) return;
    const pad = (n: number) => String(n).padStart(2, '0');
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const now = new Date();
    const time = this.createdTime() || `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    this.orderForm.created_at().value.set(`${day}T${time}`);
  }

  readonly hourOptions = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  readonly minuteOptions = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

  readonly createdHour = computed(() => this.createdTime().slice(0, 2) || null);
  readonly createdMinute = computed(() => this.createdTime().slice(3, 5) || null);

  readonly createdTimeOpen = signal(false);

  onCreatedTimeOpenChange(open: boolean): void {
    this.createdTimeOpen.set(open);
    if (!open) return;
    requestAnimationFrame(() =>
      document
        .querySelectorAll<HTMLElement>('[data-slot=time-picker] [data-selected]')
        .forEach((el) => {
          const list = el.parentElement;
          if (list) list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.offsetHeight / 2;
        }),
    );
  }

  onCreatedTimeChange(part: 'hour' | 'minute', value: string | null | undefined): void {
    const day =
      this.orderModel().created_at.slice(0, 10) ||
      this.toLocalDateTime(new Date().toISOString()).slice(0, 10);
    if (!value) return;
    const hour = part === 'hour' ? value : (this.createdHour() ?? '00');
    const minute = part === 'minute' ? value : (this.createdMinute() ?? '00');
    this.orderForm.created_at().value.set(`${day}T${hour}:${minute}`);
  }

  clearCreatedAt(): void {
    this.orderForm.created_at().value.set('');
  }

  readonly calculatedTotal = computed(() => this.itemsTotal() + this.deliveryPrice());

  readonly resolvedAmount = computed(() => {
    const manual = Number(this.orderModel().amount.trim());
    if (this.orderModel().amount.trim() && !isNaN(manual)) return manual;
    return this.calculatedTotal();
  });

  constructor() {
    if (this.orderId === null) return;

    this.adminService
      .getOrder(this.orderId)
      .pipe(
        catchError((err) => {
          const message = err?.error?.message || 'შეკვეთის ჩატვირთვა ვერ მოხერხდა';
          this.toastService.add('შეცდომა', message, 5000, 'error');
          this.router.navigate(['/admin/orders']);
          return of(null);
        }),
      )
      .subscribe((order) => {
        if (!order) return;
        if (order.source !== 'admin') {
          this.toastService.add(
            'შეცდომა',
            'მხოლოდ ხელით დამატებული შეკვეთის რედაქტირებაა შესაძლებელი',
            5000,
            'error',
          );
          this.router.navigate(['/admin/orders']);
          return;
        }
        this.populate(order);
        this.isFetching.set(false);
      });
  }

  private populate(order: Order): void {
    const items: OrderItemFields[] = order.items.map((item) => ({
      product_id: item.product_id ?? '',
      product_name: item.product_name,
      color: item.color ?? '',
      quantity: item.quantity,
      price: Number(item.price_at_purchase),
      image_url: item.product_image
        ? getProductImageUrl(
            item.product_image.product_id,
            item.product_image.image_uuid,
            item.product_image.extension,
          )
        : null,
    }));
    this.items.set(items);

    const deliveryPrice = order.delivery_price != null ? order.delivery_price / 100 : 0;
    const itemsTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const amount = order.amount / 100;
    const isDelivery = order.delivery_type === 'delivery';
    const calculated = itemsTotal + (isDelivery ? deliveryPrice : 0);

    this.orderModel.set({
      status: order.status,
      customer_type: order.customer_type || 'individual',
      customer_name: order.customer_name ?? '',
      customer_surname: order.customer_surname ?? '',
      organization_type: order.organization_type ?? 'llc',
      organization_name: order.organization_name ?? '',
      organization_code: order.organization_code ?? '',
      email: order.email ?? '',
      phone_number: String(order.phone_number ?? ''),
      secondary_phone_number: order.secondary_phone_number ?? '',
      city: order.city ?? '',
      region: order.region ?? '',
      address: order.address ?? '',
      details: order.details ?? '',
      delivery_type: order.delivery_type || 'delivery',
      delivery_time: order.delivery_time ?? '',
      delivery_price: order.delivery_price != null ? String(deliveryPrice) : '',
      comment: order.comment ?? '',
      amount: Math.abs(amount - calculated) < 0.005 ? '' : String(amount),
      payment_method: order.payment_method ?? '',
      fulfillment_method: (order.fulfillment_method ?? 'store_pickup') as FulfillmentMethod,
      personal_number: order.personal_number ?? '',
      source_comment: order.source_comment ?? '',
      is_installment_sale: order.is_installment_sale,
      is_product_exchange: order.is_product_exchange,
      created_at: this.toLocalDateTime(order.created_at),
    });
  }

  private toLocalDateTime(value: string): string {
    const date = new Date(value);
    if (isNaN(date.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.searchTerm.set(value.trim()), 350);
  }

  onProductPicked(product: ProductResponse | null | undefined): void {
    if (!product) return;
    this.addProduct(product);
  }

  clearSearch(): void {
    clearTimeout(this.searchTimer);
    this.productAutocomplete()?.resetValue();
    this.searchQuery.set('');
    this.searchTerm.set('');
  }

  getImage(product: ProductResponse): string | null {
    const image = product.images?.find((img) => img.is_primary) ?? product.images?.[0];
    if (!image) return null;
    return getProductImageUrl(product.data.id, image.image_uuid, image.extension);
  }

  addProduct(product: ProductResponse): void {
    const price = calculateDiscount(product.data);

    this.items.update((list) => [
      ...list,
      {
        product_id: product.data.id,
        product_name: product.data.name,
        color: product.images?.find((img) => img.is_primary)?.color ?? '',
        quantity: 1,
        price,
        image_url: this.getImage(product),
      },
    ]);
    this.clearSearch();
  }

  addCustomItem(): void {
    this.items.update((list) => [
      ...list,
      {
        product_id: '',
        product_name: '',
        color: '',
        quantity: 1,
        price: 0,
        image_url: null,
      },
    ]);
  }

  removeItem(index: number): void {
    this.items.update((list) => list.filter((_, i) => i !== index));
  }

  updateItem(index: number, patch: Partial<OrderItemFields>): void {
    this.items.update((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  onItemNameInput(index: number, event: Event): void {
    this.updateItem(index, { product_name: (event.target as HTMLInputElement).value });
  }

  onItemProductIdInput(index: number, event: Event): void {
    this.updateItem(index, { product_id: (event.target as HTMLInputElement).value });
  }

  onItemQuantityInput(index: number, event: Event): void {
    const quantity = Number((event.target as HTMLInputElement).value);
    this.updateItem(index, { quantity: quantity > 0 ? quantity : 1 });
  }

  onItemPriceInput(index: number, event: Event): void {
    const price = Number((event.target as HTMLInputElement).value);
    this.updateItem(index, { price: isNaN(price) || price < 0 ? 0 : price });
  }

  onItemColorChange(index: number, color: string | null | undefined): void {
    this.updateItem(index, { color: color ?? '' });
  }

  onProductExchangeChange(checked: boolean): void {
    this.orderModel.update((model) => ({
      ...model,
      is_product_exchange: checked,
      amount: checked ? '0' : '',
      payment_method: checked ? '' : this.defaultModel.payment_method,
    }));
  }

  formatPrice(value: number): string {
    return value.toFixed(2);
  }

  onSubmit(event?: Event): void {
    event?.preventDefault();
    this.submitted.set(true);

    if (this.orderForm().invalid()) {
      const errors = this.orderForm().errorSummary();
      const message =
        errors.length > 0 && errors[0].message
          ? errors[0].message
          : 'გთხოვთ შეავსოთ ყველა აუცილებელი ველი';
      this.toastService.add('შეცდომა', message, 5000, 'error');
      return;
    }

    if (this.items().length === 0) {
      this.toastService.add('შეცდომა', 'დაამატეთ მინიმუმ ერთი პროდუქტი', 5000, 'error');
      return;
    }

    this.isLoading.set(true);

    const payload = this.buildPayload();
    const request$ =
      this.orderId !== null
        ? this.adminService.replaceOrder(this.orderId, payload)
        : this.adminService.createOrder(payload);

    request$
      .pipe(
        catchError((err) => {
          this.isLoading.set(false);
          const fallback = this.isEdit
            ? 'შეკვეთის განახლება ვერ მოხერხდა'
            : 'შეკვეთის შექმნა ვერ მოხერხდა';
          this.toastService.add('შეცდომა', err?.error?.message || fallback, 5000, 'error');
          return of(null);
        }),
      )
      .subscribe((order) => {
        this.isLoading.set(false);
        if (order) {
          const message = this.isEdit
            ? `შეკვეთა განახლდა: ${order.order_id}`
            : `შეკვეთა შეიქმნა: ${order.order_id}`;
          this.toastService.add('წარმატებული', message, 3000, 'success');
          this.router.navigate(['/admin/orders']);
        }
      });
  }

  private buildPayload(): CreateOrderRequest {
    const model = this.orderModel();
    const isCompany = model.customer_type === 'company';

    const items: CreateOrderItem[] = this.items().map((item) => ({
      product_id: item.product_id.trim(),
      color: item.color.trim(),
      quantity: item.quantity,
      price: item.price,
      product_name: item.product_name.trim(),
    }));

    const payload: CreateOrderRequest = {
      status: model.status,
      payment_method: model.payment_method || undefined,
      fulfillment_method: model.fulfillment_method,
      amount: this.resolvedAmount(),
      customer_type: model.customer_type,
      email: model.email.trim(),
      phone_number: model.phone_number.trim(),
      secondary_phone_number: model.secondary_phone_number.trim(),
      address: model.address.trim(),
      city: model.city.trim(),
      region: model.region.trim(),
      details: model.details.trim(),
      delivery_type: model.delivery_type,
      delivery_time: model.delivery_type === 'pickup' ? '' : model.delivery_time,
      delivery_price: this.deliveryPrice(),
      comment: model.comment.trim(),
      source_comment: model.source_comment.trim(),
      personal_number: model.personal_number.trim(),
      is_installment_sale: model.is_installment_sale,
      is_product_exchange: model.is_product_exchange,
      created_at: model.created_at ? new Date(model.created_at).toISOString() : undefined,
      items,
    };

    if (isCompany) {
      payload.organization_type = model.organization_type;
      payload.organization_name = model.organization_name.trim();
      payload.organization_code = model.organization_code.trim();
    } else {
      payload.customer_name = model.customer_name.trim();
      payload.customer_surname = model.customer_surname.trim();
    }

    return payload;
  }

  cancel(): void {
    this.router.navigate(['/admin/orders']);
  }
}
