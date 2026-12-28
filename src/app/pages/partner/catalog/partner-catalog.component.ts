import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { ProductResponse } from '@core/interfaces/products.interface';
import { PartnerDraftService } from '@core/services/partner/partner-draft.service';
import { PartnerService } from '@core/services/partner/partner.service';
import { ProductsService } from '@core/services/products/products.service';
import { ToastService } from '@core/services/toast.service';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { formatMoney } from '@utils/companies';
import { productRetailPrice } from '@utils/partners';
import { getProductImageUrl } from '@utils/product-image-url';
import { generateProductSlug } from '@utils/slug';

const DEFAULT_LIMIT = 20;

@Component({
  selector: 'app-partner-catalog',
  imports: [
    RouterLink,
    PaginationComponent,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmTableImports,
  ],
  templateUrl: './partner-catalog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerCatalogComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productsService = inject(ProductsService);
  private readonly partnerService = inject(PartnerService);
  private readonly toastService = inject(ToastService);
  readonly draft = inject(PartnerDraftService);
  private debounceTimer?: number;

  readonly formatMoney = formatMoney;

  readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  readonly searchQuery = signal<string>(this.route.snapshot.queryParams['query'] ?? '');
  readonly selectedColors = signal<Record<string, string>>({});

  readonly limit = computed(() => Number(this.params()['limit']) || DEFAULT_LIMIT);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);

  readonly productsResource = rxResource({
    params: () => {
      const query = new URLSearchParams({
        limit: String(this.limit()),
        offset: String(this.offset()),
        enabled: 'true',
      });
      const search = this.params()['query'];
      if (search) query.set('query', search);
      return query.toString();
    },
    stream: ({ params }) => this.productsService.searchProduct(params),
  });

  readonly products = computed<ProductResponse[]>(() =>
    this.productsResource.hasValue() ? this.productsResource.value().products : [],
  );
  readonly total = computed(() =>
    this.productsResource.hasValue() ? this.productsResource.value().total : 0,
  );
  readonly currentPage = computed(() => Math.floor(this.offset() / this.limit()) + 1);
  readonly totalPages = computed(() => Math.ceil(this.total() / this.limit()));
  readonly showingFrom = computed(() => Math.min(this.offset() + 1, this.total()));
  readonly showingTo = computed(() => Math.min(this.offset() + this.limit(), this.total()));

  retailPrice(product: ProductResponse): number {
    return productRetailPrice(product.data);
  }

  dealerPrice(product: ProductResponse): number | null {
    return this.partnerService.pricingFor(product.data.id, this.retailPrice(product))?.price ?? null;
  }

  colors(product: ProductResponse): string[] {
    return [...new Set(product.images.map((img) => img.color).filter(Boolean))];
  }

  stock(product: ProductResponse): number {
    const color = this.selectedColor(product);
    const stockByColor = new Map<string, number>();
    for (const img of product.images) {
      if (color && img.color !== color) continue;
      stockByColor.set(img.color, Math.max(stockByColor.get(img.color) ?? 0, img.quantity));
    }
    return [...stockByColor.values()].reduce((sum, quantity) => sum + quantity, 0);
  }

  selectedColor(product: ProductResponse): string | null {
    const colors = this.colors(product);
    if (colors.length <= 1) return colors[0] ?? null;
    return this.selectedColors()[product.data.id] ?? null;
  }

  setColor(product: ProductResponse, color: string | null | undefined): void {
    if (!color) return;
    this.selectedColors.update((map) => ({ ...map, [product.data.id]: color }));
  }

  imageUrl(product: ProductResponse): string | null {
    const color = this.selectedColor(product);
    const image =
      product.images.find((img) => color && img.color === color) ??
      product.images.find((img) => img.is_primary) ??
      product.images[0];
    return image ? getProductImageUrl(product.data.id, image.image_uuid, image.extension) : null;
  }

  productUrl(product: ProductResponse): string {
    return `/products/${generateProductSlug(product.data.name)}/${product.data.id}`;
  }

  addToOrder(product: ProductResponse): void {
    const colors = this.colors(product);
    const color = this.selectedColor(product);
    if (colors.length > 1 && !color) {
      this.toastService.add('ფერი', 'აირჩიეთ ფერი', 3000, 'error');
      return;
    }
    if (this.stock(product) <= 0) {
      this.toastService.add('მარაგი', 'პროდუქტი არ არის მარაგში', 3000, 'error');
      return;
    }
    this.draft.addProduct(product, color);
    this.toastService.add('დაემატა', product.data.name, 2000, 'success');
  }

  async copyDescription(product: ProductResponse): Promise<void> {
    const text = [product.data.name, product.data.description ?? ''].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      this.toastService.add('დაკოპირდა', 'აღწერა დაკოპირდა', 2000, 'success');
    } catch {
      this.toastService.add('შეცდომა', 'კოპირება ვერ მოხერხდა', 3000, 'error');
    }
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      this.updateQueryParams({ query: value.trim() || undefined, offset: undefined });
    }, 400);
  }

  clearSearch(): void {
    clearTimeout(this.debounceTimer);
    this.searchQuery.set('');
    this.updateQueryParams({ query: undefined, offset: undefined });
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
