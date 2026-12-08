import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { CategoryTreeNode } from '@core/interfaces/categories.interface';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { catchError, finalize, map, of, tap } from 'rxjs';
import { ProductResponse, ProductSearchResponse } from '@core/interfaces/products.interface';
import { generateProductSlug } from '@utils/slug';
import { calculateDiscount } from '@utils/discountedPrice';
import { getProductImageUrl } from '@utils/product-image-url';
import { AdminService } from '@core/services/admin/admin.service';
import { CategoriesService } from '@core/services/categories/categories.service';
import { ToastService } from '@core/services/toast.service';

@Component({
  selector: 'app-admin-products',
  imports: [
    DecimalPipe,
    NgTemplateOutlet,
    RouterLink,
    PaginationComponent,
    HlmAlertDialogImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmComboboxImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmSwitchImports,
    HlmTableImports,
    HlmTooltipImports,
  ],
  templateUrl: './admin-products.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminProductsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly toastService = inject(ToastService);
  private debounceTimer?: number;

  readonly searchQuery = signal<string>('');
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly productToDelete = signal<string | null>(null);
  readonly isDeleting = signal(false);
  private readonly togglingIds = signal<ReadonlySet<string>>(new Set());

  isToggling(id: string): boolean {
    return this.togglingIds().has(id);
  }

  discountedPrice(product: ProductResponse): number {
    return calculateDiscount(product.data);
  }

  readonly sortOptions: ComboboxItems[] = [
    { label: 'ფასი: კლებადობით', value: 'price_desc' },
    { label: 'ფასი: ზრდადობით', value: 'price_asc' },
  ];

  readonly statusOptions: ComboboxItems[] = [
    { label: 'ყველა', value: 'all' },
    { label: 'აქტიური', value: 'enabled' },
    { label: 'გამორთული', value: 'disabled' },
  ];

  readonly sortToString = (value: string) =>
    this.sortOptions.find((o) => o.value === value)?.label ?? '';

  readonly statusToString = (value: string) =>
    this.statusOptions.find((o) => o.value === value)?.label ?? '';

  readonly categoryToString = (value: string) =>
    this.categoryItems().find((o) => o.value === value)?.label ?? '';

  readonly params = toSignal(this.route.queryParams, {
    initialValue: {} as Params,
  });

  readonly statusFilter = computed(() => {
    const enabled = this.params()['enabled'];
    return enabled === 'true' ? 'enabled' : enabled === 'false' ? 'disabled' : 'all';
  });

  readonly categoryTree = rxResource({
    defaultValue: [] as CategoryTreeNode[],
    stream: () => this.categoriesService.getCategoryTree().pipe(map((res) => res.categories)),
  });

  readonly categoryItems = computed<ComboboxItems[]>(() => {
    const tree = this.categoryTree.value();
    const items: ComboboxItems[] = [];
    for (const parent of tree) {
      items.push({ value: '0:' + parent.id, label: parent.name });
      for (const child of parent.children) {
        items.push({ value: '1:' + child.id, label: child.name });
      }
    }
    return items;
  });

  readonly selectedCategoryValue = computed(() => {
    const childParam = this.params()['child_category_id'];
    if (childParam) return '1:' + childParam;
    const parentParam = this.params()['parent_category_id'];
    if (parentParam) return '0:' + parentParam;
    return undefined;
  });

  readonly searchResponse = rxResource({
    defaultValue: { products: [], total: 0, limit: 0, offset: 0 } as ProductSearchResponse,
    params: () => new URLSearchParams(this.params()).toString(),
    stream: ({ params }) => this.adminService.searchProduct(params),
  });

  readonly products = computed(() => this.searchResponse.value().products);
  readonly totalProducts = computed(() => this.searchResponse.value().total);
  readonly currentPage = computed(() => {
    const offset = Number(this.params()['offset']) || 0;
    const limit = Number(this.params()['limit']) || 12;
    return Math.floor(offset / limit) + 1;
  });
  readonly totalPages = computed(() => {
    const limit = Number(this.params()['limit']) || 12;
    return Math.ceil(this.totalProducts() / limit);
  });
  readonly limit = computed(() => Number(this.params()['limit']) || 12);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);

  readonly showingFrom = computed(() => {
    const offset = this.offset();
    return Math.min(offset + 1, this.totalProducts());
  });

  readonly showingTo = computed(() => {
    const offset = this.offset();
    const limit = this.limit();
    return Math.min(offset + limit, this.totalProducts());
  });

  getProductImage(product: ProductResponse): string {
    const primaryImage = product.images.find((image) => image.is_primary);
    if (!primaryImage) return '';
    return getProductImageUrl(product.data.id, primaryImage.image_uuid, primaryImage.extension);
  }

  getProductLink(product: ProductResponse): string[] {
    const slug = generateProductSlug(product.data.name);
    return ['/products', slug, product.data.id.toString()];
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);

    clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      this.updateQueryParams({
        query: value || undefined,
        offset: 0,
      });
    }, 400);
  }

  onCategoryChange(value: string | undefined): void {
    if (!value) {
      this.updateQueryParams({ parent_category_id: undefined, child_category_id: undefined, offset: 0 });
      return;
    }
    const [level, id] = value.split(':');
    if (level === '0') {
      this.updateQueryParams({ parent_category_id: id, child_category_id: undefined, offset: 0 });
    } else {
      this.updateQueryParams({ child_category_id: id, parent_category_id: undefined, offset: 0 });
    }
  }

  onSortChange(value: string | undefined): void {
    this.updateQueryParams({ sort_by: value });
  }

  onStatusChange(value: string | undefined): void {
    if (value === 'all' || !value) {
      this.updateQueryParams({ enabled: undefined });
    } else {
      this.updateQueryParams({
        enabled: value === 'enabled' ? 'true' : 'false',
      });
    }
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.updateQueryParams({ query: undefined });
  }

  private updateQueryParams(params: Record<string, string | number | undefined>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
    });
  }

  openDeleteModal(productId: string): void {
    this.productToDelete.set(productId);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) return;
    this.isDeleteModalOpen.set(false);
    this.productToDelete.set(null);
  }

  confirmDelete(): void {
    const productId = this.productToDelete();
    if (productId === null || this.isDeleting()) return;

    this.isDeleting.set(true);
    let toastParams: [string, string, number, 'success' | 'error'] | null = null;

    this.adminService
      .deleteProduct(productId)
      .pipe(
        tap(() => {
          toastParams = ['წარმატება', 'პროდუქტი წარმატებით წაიშალა', 3000, 'success'];
          this.searchResponse.reload();
        }),
        catchError((error) => {
          toastParams = ['შეცდომა', error.error.message, 3000, 'error'];
          return of(null);
        }),
        finalize(() => {
          if (toastParams) {
            this.toastService.add(...toastParams);
          }
          this.isDeleting.set(false);
          this.closeDeleteModal();
        }),
      )
      .subscribe();
  }

  onPageChange(page: number): void {
    const offset = (page - 1) * this.limit();
    this.updateQueryParams({ offset, limit: this.limit() });
  }

  onLimitChangeValue(value: string): void {
    this.updateQueryParams({ limit: value || '12', offset: 0 });
  }

  toggleProductStatus(productId: string, currentStatus: boolean): void {
    if (this.isToggling(productId)) return;
    this.togglingIds.update((ids) => new Set(ids).add(productId));
    let toastParams: [string, string, number, 'success' | 'error'] | null = null;

    this.adminService
      .updateProduct(productId, { enabled: !currentStatus } as any)
      .pipe(
        tap(() => {
          toastParams = [
            'წარმატება',
            currentStatus ? 'პროდუქტი გამორთულია' : 'პროდუქტი ჩართულია',
            3000,
            'success',
          ];
          this.searchResponse.reload();
        }),
        catchError((error) => {
          toastParams = ['შეცდომა', error.error.message, 3000, 'error'];
          this.searchResponse.reload();
          return of(null);
        }),
        finalize(() => {
          if (toastParams) {
            this.toastService.add(...toastParams);
          }
          this.togglingIds.update((ids) => {
            const next = new Set(ids);
            next.delete(productId);
            return next;
          });
        }),
      )
      .subscribe();
  }
}
