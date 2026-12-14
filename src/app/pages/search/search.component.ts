import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { ProductsService } from '@core/services/products/products.service';
import { CategoriesService } from '@core/services/categories/categories.service';
import { CategoryTreeNode } from '@core/interfaces/categories.interface';
import { DropdownComponent } from '@shared/components/ui/dropdown/dropdown.component';
import { ProductCardComponent } from '@shared/components/ui/product-card/product-card.component';
import { ProductCardSkeletonComponent } from '@shared/components/ui/product-card-skeleton/product-card-skeleton.component';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { SharedModule } from '@shared/shared.module';
import { DragScrollDirective } from '@core/directives/drag-scroll.directive';
import { ProductFacets, ProductSearchResponse } from '@core/interfaces/products.interface';
import { getColorLabel } from '@utils/colors';
import { map } from 'rxjs';
import { CableType } from '@core/interfaces/admin/cable-types.interface';
import { SeoService } from '@core/services/seo/seo.service';
import { SchemaService } from '@core/services/seo/schema.service';
import { findCategoryBySlug, resolveCategoryRoute } from '@utils/category';
import { getCategoryContent } from '@utils/category-content';
import { getProductPageUrl } from '@utils/product-url';
import { SITE_ORIGIN } from '@utils/store-info';

@Component({
  selector: 'app-search',
  imports: [
    SharedModule,
    DragScrollDirective,
    DropdownComponent,
    ProductCardComponent,
    ProductCardSkeletonComponent,
    PaginationComponent,
  ],
  templateUrl: './search.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    @keyframes fade-in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    @keyframes fade-out {
      from {
        opacity: 1;
      }
      to {
        opacity: 0;
      }
    }

    @keyframes slide-up-fade {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes slide-down-enter {
      from {
        opacity: 0;
        transform: translateY(-8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes slide-up-leave {
      from {
        opacity: 1;
        transform: translateY(0);
      }
      to {
        opacity: 0;
        transform: translateY(-8px);
      }
    }

    @keyframes slide-left-enter {
      from {
        opacity: 0;
        transform: translateX(16px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    @keyframes mobile-sheet-enter {
      from {
        transform: translateY(100%);
      }
      to {
        transform: translateY(0);
      }
    }

    @keyframes mobile-sheet-leave {
      from {
        transform: translateY(0);
      }
      to {
        transform: translateY(100%);
      }
    }

    @keyframes scale-fade-in {
      from {
        opacity: 0;
        transform: scale(0.97);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }
  `,
})
export class SearchComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly seoService = inject(SeoService);
  private readonly schemaService = inject(SchemaService);
  private debounceTimer?: number;

  readonly seoTitle = computed(() => {
    const children = this.selectedChildren();
    const parent = this.selectedParent();
    const query = this.searchTerm().trim();
    const categoryTitle = this.categoryContent()?.title;

    if (categoryTitle && children.length <= 1) return categoryTitle;
    if (children.length || parent) return `${this.seoSubject()}: ფასები და ონლაინ ყიდვა | Tene`;
    if (query) return `${query}: ძიების შედეგები | Tene`;
    return 'პროდუქტების ძიება | Tene';
  });

  readonly seoSubject = computed(() => {
    const children = this.selectedChildren();
    if (children.length) return children.map((c) => c.name).join(', ');
    return this.selectedParent()?.name || this.searchTerm().trim() || 'პროდუქტები';
  });

  constructor() {
    effect(() => {
      const title = this.seoTitle();
      const total = this.totalProducts();
      const slug = this.categorySlug();
      const countLabel = total > 0 ? `${total}+ პროდუქტი` : 'ფართო არჩევანი';
      const content = this.categoryContent();
      const description =
        content?.description ??
        `${this.seoSubject()}: ${countLabel}, ოფიციალური გარანტია, სწრაფი მიწოდება საქართველოს მასშტაბით. შეადარეთ ფასები Tene.ge-ზე.`;
      const url = slug ? `${SITE_ORIGIN}/${slug}` : `${SITE_ORIGIN}/search`;

      this.seoService.setMetaTags({ title, description, url, type: 'website' });

      this.schemaService.clearSchemas();
      const match = this.slugCategory();
      if (!match) return;

      const crumbs = [{ name: 'მთავარი', url: `${SITE_ORIGIN}/` }];
      if (match.parent) {
        crumbs.push({ name: match.parent.name, url: `${SITE_ORIGIN}/${match.parent.slug}` });
      }
      crumbs.push({ name: match.node.name, url });
      this.schemaService.addBreadcrumbSchema(crumbs);

      const products = this.products().slice(0, 10);
      if (products.length > 0) {
        this.schemaService.addCollectionSchema({
          name: match.node.name,
          description,
          url,
          total,
          items: products.map((p) => ({
            name: p.data.name,
            url: getProductPageUrl(p),
          })),
        });
      }

      if (this.showCategoryContent()) {
        this.schemaService.addFaqSchema(content?.faqs ?? []);
      }
    });

    effect(() => {
      const tree = this.categoryTree.value();
      if (tree.length === 0) return;

      if (this.categorySlug()) {
        if (!this.slugCategory()) {
          this.router.navigate(['/404'], { replaceUrl: true });
        }
        return;
      }

      const query = this.queryParams();
      const target = resolveCategoryRoute(
        tree,
        query['parent_category_id'],
        query['child_category_id'],
      );
      if (target) {
        this.router.navigate(['/', target.slug], {
          queryParams: {
            ...query,
            parent_category_id: undefined,
            child_category_id: target.childIds ?? undefined,
          },
          replaceUrl: true,
        });
      }
    });
  }

  readonly getColorLabel = getColorLabel;

  readonly categorySlug = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('category_slug'))),
    { initialValue: this.route.snapshot.paramMap.get('category_slug') },
  );

  readonly slugCategory = computed(() => {
    const slug = this.categorySlug();
    return slug ? findCategoryBySlug(this.categoryTree.value(), slug) : null;
  });

  readonly categoryContent = computed(() => {
    const match = this.slugCategory();
    return match ? getCategoryContent(match.node) : null;
  });

  readonly heading = computed(() => this.categoryContent()?.heading ?? 'პროდუქტები');

  readonly showCategoryContent = computed(() => this.offset() === 0 && !this.searchTerm().trim());

  readonly categoryReady = computed(() => !this.categorySlug() || !!this.slugCategory());

  readonly queryParams = toSignal(this.route.queryParams, {
    initialValue: {} as Params,
  });

  readonly params = computed<Params>(() => {
    const query = this.queryParams();
    const match = this.slugCategory();
    if (!match) return query;
    const base = match.parent
      ? { child_category_id: '' + match.node.id }
      : { parent_category_id: '' + match.node.id };
    return { ...base, ...query };
  });
  readonly isFilterOpen = signal<boolean>(false);
  readonly categoryPanelPointerMoved = signal(false);
  readonly isCategoryExpanded = signal(
    this.route.snapshot.queryParamMap.get('expand_categories') === 'true',
    {
      equal: (a, b) => {
        if (a !== b) this.categoryPanelPointerMoved.set(false);
        return a === b;
      },
    },
  );
  readonly expandedParentId = linkedSignal(() => {
    const tree = this.categoryTree.value();
    const paramId = untracked(this.selectedParentId);
    if (paramId) {
      const match = tree.find((c) => '' + c.id === paramId);
      if (match) return match.id;
    }
    return tree[0]?.id ?? null;
  });
  readonly drilledParentId = signal<number | null>(null);
  readonly drilledParent = computed(() => {
    const id = this.drilledParentId();
    if (id === null) return null;
    return this.categoryTree.value().find((c) => c.id === id) ?? null;
  });
  readonly brandSearch = signal<string>('');
  readonly categorySearch = signal<string>('');
  readonly showAllBrands = signal(false);
  readonly showAllColors = signal(false);
  readonly showAllCategories = signal(false);

  readonly sortOptions: ComboboxItems[] = [
    { label: 'პოპულარული', value: 'views_desc' },
    { label: 'ფასი: კლებადობით', value: 'price_desc' },
    { label: 'ფასი: ზრდადობით', value: 'price_asc' },
  ];

  readonly sortBy = computed(() => this.params()['sort_by'] ?? 'views_desc');

  readonly searchResponse = rxResource({
    defaultValue: { products: [], total: 0, limit: 0, offset: 0 } as ProductSearchResponse,
    params: () => {
      if (!this.categoryReady()) return undefined;
      const urlParams = new URLSearchParams(this.params());
      if (urlParams.has('child_category_id')) {
        urlParams.delete('parent_category_id');
      }
      urlParams.set('sort_by', this.sortBy());
      return urlParams.toString();
    },
    stream: ({ params }) => this.productsService.searchProduct(params),
  });

  readonly searchTerm = computed(() => this.params()['query'] ?? '');

  setSearchTerm(value: string): void {
    const term = value.trim();
    if (!term) {
      this.updateParams({ query: undefined, offset: undefined });
      return;
    }
    this.setParam('query', value, 300);
  }

  readonly shownResponse = linkedSignal<
    { response: ProductSearchResponse; loading: boolean },
    ProductSearchResponse
  >({
    source: () => ({
      response: this.searchResponse.value(),
      loading: this.searchResponse.isLoading(),
    }),
    computation: ({ response, loading }, previous) =>
      loading && previous ? previous.value : response,
  });

  readonly products = computed(() => this.shownResponse().products);
  readonly totalProducts = computed(() => this.shownResponse().total);
  readonly limit = computed(() => Number(this.params()['limit']) || 12);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);
  readonly currentPage = computed(() => Math.floor(this.offset() / this.limit()) + 1);
  readonly totalPages = computed(() => Math.ceil(this.totalProducts() / this.limit()));
  readonly showingFrom = computed(() => Math.min(this.offset() + 1, this.totalProducts()));
  readonly showingTo = computed(() => Math.min(this.offset() + this.limit(), this.totalProducts()));

  readonly facets = rxResource({
    defaultValue: { brands: [], colors: [], categories: [] } as ProductFacets,
    params: () => {
      if (!this.categoryReady()) return undefined;
      const urlParams = new URLSearchParams(this.params());

      urlParams.delete('sort_by');
      urlParams.delete('offset');
      urlParams.delete('limit');

      return urlParams.toString();
    },
    stream: ({ params }) => this.productsService.getFacets(params),
  });

  readonly categoryTree = rxResource({
    defaultValue: [] as CategoryTreeNode[],
    stream: () =>
      this.categoriesService.getCategoryTree().pipe(
        map((res) => {
          return res.categories;
        }),
      ),
  });

  readonly cableTypes = rxResource({
    defaultValue: [] as CableType[],
    params: () => (this.selectedParentId() == 66 ? true : undefined),
    stream: () => this.productsService.getCableTypes(),
  });

  readonly selectedParentId = computed(() => {
    const parentParam = this.params()['parent_category_id'];
    if (parentParam) return parentParam;

    const childParam = this.params()['child_category_id'];
    if (!childParam) return null;

    const firstChildId = childParam.split(',')[0];
    const parents = this.categoryTree.value();
    const parent = parents.find((p) => p.children.some((c) => '' + c.id === firstChildId));
    return parent ? '' + parent.id : null;
  });

  readonly selectedParent = computed(() => {
    const id = this.selectedParentId();
    if (!id) return null;
    return this.categoryTree.value().find((c) => '' + c.id === id) ?? null;
  });

  readonly selectedChildren = computed(() => {
    const childParam = this.params()['child_category_id'] as string | undefined;
    if (!childParam) return [];
    const ids = new Set(childParam.split(','));
    const all = this.categoryTree.value().flatMap((p) => p.children);
    return all.filter((c) => ids.has('' + c.id));
  });

  readonly filteredBrands = computed(() => {
    const search = this.brandSearch().toLowerCase();
    const brands = this.facets.value().brands;

    if (!search) {
      return brands;
    }

    return brands.filter((brand) => brand.name.toLowerCase().includes(search));
  });

  readonly filteredCategories = computed(() => {
    const search = this.categorySearch().toLowerCase();
    const categories = this.facets.value().categories.filter((cat) => cat.parent_id);

    if (!search) {
      return categories;
    }

    return categories.filter((category) => category.name.toLowerCase().includes(search));
  });

  onMobileParentClick(category: CategoryTreeNode): void {
    if (category.children.length > 0) {
      this.drilledParentId.set(category.id);
    } else {
      this.selectCategory('parent_category_id', '' + category.id);
    }
  }

  toggleCategoryPanel(): void {
    if (this.isCategoryExpanded()) {
      this.closeCategoryPanel();
    } else {
      this.isCategoryExpanded.set(true);
    }
  }

  closeCategoryPanel(): void {
    this.resetCategoryPanel();
    if (this.params()['expand_categories']) {
      this.updateParams({ expand_categories: undefined });
    }
  }

  selectCategory(key: string, value: string): void {
    this.resetCategoryPanel();
    this.setParam(key, value);
  }

  private resetCategoryPanel(): void {
    this.drilledParentId.set(null);
    this.isCategoryExpanded.set(false);
  }

  setParam(key: string, value: string | undefined, debounce = 0): void {
    if (debounce > 0) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = window.setTimeout(() => {
        this.updateParam(key, value);
      }, debounce);
    } else {
      this.updateParam(key, value);
    }
  }

  private readonly paginationKeys = new Set(['offset', 'limit', 'sort_by']);

  private updateParam(key: string, value: string | undefined): void {
    if (key === 'parent_category_id' || key === 'child_category_id') {
      this.navigateToCategory(key, value);
      return;
    }

    const queryParams: Record<string, string | number | undefined> = {
      [key]: value,
      expand_categories: undefined,
    };

    if (!this.paginationKeys.has(key)) {
      queryParams['offset'] = undefined;
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }

  private navigateToCategory(key: string, value: string | undefined): void {
    const tree = this.categoryTree.value();
    const target =
      key === 'parent_category_id'
        ? resolveCategoryRoute(tree, value, null)
        : (resolveCategoryRoute(tree, null, value) ??
          resolveCategoryRoute(tree, this.selectedParentId(), null));

    this.router.navigate(target ? ['/', target.slug] : ['/search'], {
      queryParams: {
        ...this.queryParams(),
        parent_category_id: undefined,
        child_category_id: target?.childIds ?? undefined,
        offset: undefined,
        expand_categories: undefined,
      },
    });
  }

  toggleParam(key: string, value: string, checked: boolean): void {
    const current = this.params()[key] as string | undefined;
    const values = current ? current.split(',') : [];

    const updated = checked ? [...values, value] : values.filter((v: string) => v !== value);
    this.setParam(key, updated.length ? updated.join(',') : undefined);
  }

  hasValue(key: string, value: string): boolean {
    const current = this.params()[key] as string | undefined;
    return current ? current.split(',').includes(value) : false;
  }

  clearAll(): void {
    const { query } = this.params();
    const preserved: Record<string, string> = {};
    if (query) preserved['query'] = query;
    this.router.navigate(['/search'], {
      queryParams: Object.keys(preserved).length ? preserved : undefined,
    });
  }

  onPageChange(page: number): void {
    const offset = (page - 1) * this.limit();
    this.updateParams({ offset, limit: this.limit() });
  }

  onLimitChangeValue(value: string): void {
    this.updateParams({ limit: value || '12', offset: 0 });
  }

  private updateParams(params: Record<string, string | number | undefined>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
    });
  }
}
