import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';
import { PartnerProductDiscount } from '@core/interfaces/partner.interface';
import { ProductResponse } from '@core/interfaces/products.interface';
import { AdminService } from '@core/services/admin/admin.service';
import { PartnersAdminService } from '@core/services/admin/partners.service';
import { ToastService } from '@core/services/toast.service';
import { HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { errorMessage, formatMoney } from '@utils/companies';
import { partnerPricing, productRetailPrice } from '@utils/partners';
import { getProductImageUrl } from '@utils/product-image-url';

type DiscountType = 'percent' | 'price';

interface SelectedProduct {
  id: string;
  name: string;
  sku: string;
  retailPrice: number;
  isCable: boolean;
}

@Component({
  selector: 'app-partner-product-discounts',
  imports: [
    DecimalPipe,
    AdminDialogComponent,
    HlmAutocompleteImports,
    HlmButtonImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSkeletonImports,
    HlmTableImports,
    HlmToggleGroupImports,
    HlmTooltipImports,
  ],
  templateUrl: './partner-product-discounts.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerProductDiscountsComponent {
  private readonly adminService = inject(AdminService);
  private readonly partnersService = inject(PartnersAdminService);
  private readonly toastService = inject(ToastService);
  private searchTimer?: number;

  readonly partnerId = input.required<number>();
  readonly globalDiscount = input.required<number>();

  readonly formatMoney = formatMoney;

  readonly discountsResource = rxResource({
    params: () => this.partnerId(),
    stream: ({ params }) => this.partnersService.listProductDiscounts(params),
  });

  readonly discounts = computed<PartnerProductDiscount[]>(() =>
    this.discountsResource.hasValue() ? this.discountsResource.value() : [],
  );

  readonly productQuery = signal('');
  private readonly productTerm = signal('');
  readonly productToString = (product: ProductResponse) => product?.data.name ?? '';

  readonly productsResource = rxResource({
    params: () => this.productTerm() || undefined,
    stream: ({ params }) =>
      params
        ? this.adminService.searchProduct(new URLSearchParams({ query: params, limit: '10' }).toString())
        : of(undefined),
  });

  readonly productResults = computed<ProductResponse[]>(() =>
    this.productsResource.hasValue() ? (this.productsResource.value()?.products ?? []) : [],
  );

  readonly dialogOpen = signal(false);
  readonly submitted = signal(false);
  readonly selected = signal<SelectedProduct | null>(null);
  readonly discountType = signal<DiscountType>('percent');
  readonly value = signal('');
  readonly isSaving = signal(false);
  readonly deletingId = signal<string | null>(null);

  private readonly parsedValue = computed(() => {
    const raw = this.value().replace(',', '.').trim();
    return raw === '' ? NaN : Number(raw);
  });

  readonly valueError = computed(() => {
    const product = this.selected();
    const value = this.parsedValue();
    if (!product) return null;
    if (this.value().trim() === '') return this.submitted() ? 'მიუთითეთ მნიშვნელობა' : null;
    if (this.discountType() === 'percent') {
      return value >= 0 && value < 100 ? null : 'ფასდაკლება უნდა იყოს 0-დან 100%-მდე';
    }
    return value > 0 && value <= product.retailPrice
      ? null
      : `ფასი უნდა იყოს 0-ზე მეტი და არაუმეტეს ${formatMoney(product.retailPrice)}`;
  });

  readonly canSave = computed(
    () => !!this.selected() && Number.isFinite(this.parsedValue()) && !this.valueError() && !this.isSaving(),
  );

  readonly preview = computed(() => {
    const product = this.selected();
    if (!product || !Number.isFinite(this.parsedValue()) || this.valueError()) return null;
    const value = String(this.parsedValue());
    const isPercent = this.discountType() === 'percent';
    return partnerPricing(product.retailPrice, this.globalDiscount(), {
      discount_percent: isPercent ? value : null,
      discounted_price: isPercent ? null : value,
    });
  });

  pricing(discount: PartnerProductDiscount) {
    return partnerPricing(Number(discount.retail_price), this.globalDiscount(), discount);
  }

  imageUrl(discount: PartnerProductDiscount): string | null {
    return discount.image_uuid && discount.image_extension
      ? getProductImageUrl(discount.product_id, discount.image_uuid, discount.image_extension)
      : null;
  }

  onProductSearch(value: string): void {
    this.productQuery.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.productTerm.set(value.trim()), 300);
  }

  onProductPicked(product: ProductResponse | null | undefined): void {
    if (!product) return;
    const existing = this.discounts().find((d) => d.product_id === product.data.id);
    if (existing) {
      this.edit(existing);
      return;
    }
    this.select({
      id: product.data.id,
      name: product.data.name,
      sku: product.data.sku,
      retailPrice: productRetailPrice(product.data),
      isCable: product.data.cable_type_id !== null,
    });
  }

  edit(discount: PartnerProductDiscount): void {
    this.select(
      {
        id: discount.product_id,
        name: discount.product_name,
        sku: discount.sku,
        retailPrice: Number(discount.retail_price),
        isCable: discount.cable_type_id !== null,
      },
      discount.discounted_price !== null ? 'price' : 'percent',
      String(Number(discount.discounted_price ?? discount.discount_percent)),
    );
  }

  setDiscountType(type: unknown): void {
    if ((type !== 'percent' && type !== 'price') || type === this.discountType()) return;
    this.discountType.set(type);
    this.value.set('');
    this.submitted.set(false);
  }

  add(): void {
    this.reset();
    this.dialogOpen.set(true);
  }

  reset(): void {
    clearTimeout(this.searchTimer);
    this.dialogOpen.set(false);
    this.submitted.set(false);
    this.selected.set(null);
    this.value.set('');
    this.productQuery.set('');
    this.productTerm.set('');
  }

  save(): void {
    this.submitted.set(true);
    const product = this.selected();
    if (!product || !this.canSave()) return;

    const value = this.parsedValue();
    this.isSaving.set(true);
    this.partnersService
      .setProductDiscount(
        this.partnerId(),
        product.id,
        this.discountType() === 'percent' ? { discount_percent: value } : { discounted_price: value },
      )
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.reset();
          this.toastService.add('წარმატება', 'ფასდაკლება შენახულია', 3000, 'success');
          this.discountsResource.reload();
        },
        error: (error) => {
          this.isSaving.set(false);
          this.toastService.add('შეცდომა', errorMessage(error, 'შენახვა ვერ მოხერხდა'), 5000, 'error');
        },
      });
  }

  remove(discount: PartnerProductDiscount): void {
    if (this.deletingId()) return;

    this.deletingId.set(discount.product_id);
    this.partnersService.deleteProductDiscount(this.partnerId(), discount.product_id).subscribe({
      next: () => {
        this.deletingId.set(null);
        if (this.selected()?.id === discount.product_id) this.reset();
        this.toastService.add('წარმატება', 'პროდუქტზე იმოქმედებს გლობალური ფასდაკლება', 3000, 'success');
        this.discountsResource.reload();
      },
      error: (error) => {
        this.deletingId.set(null);
        this.toastService.add('შეცდომა', errorMessage(error, 'წაშლა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  private select(product: SelectedProduct, type: DiscountType = 'percent', value = ''): void {
    this.selected.set(product);
    this.discountType.set(type);
    this.value.set(value);
    this.submitted.set(false);
    this.dialogOpen.set(true);
  }
}
