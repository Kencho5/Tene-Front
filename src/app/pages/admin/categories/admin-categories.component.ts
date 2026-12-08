import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { catchError, finalize, map, of, tap } from 'rxjs';
import { AdminService } from '@core/services/admin/admin.service';
import { ToastService } from '@core/services/toast.service';
import { Category } from '@core/interfaces/admin/categories.interface';
import { CategoryTreeNode } from '@core/interfaces/categories.interface';

interface CategoryWithDepth extends Category {
  depth: number;
  hasChildren: boolean;
  ancestorIds: number[];
}

@Component({
  selector: 'app-admin-categories',
  imports: [
    RouterLink,
    PaginationComponent,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmSwitchImports,
    HlmTableImports,
    HlmTooltipImports,
  ],
  templateUrl: './admin-categories.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCategoriesComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private debounceTimer?: number;

  readonly searchQuery = signal<string>('');
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly categoryToDelete = signal<number | null>(null);
  readonly expandedIds = signal<ReadonlySet<number>>(new Set());
  readonly isDeleting = signal(false);
  private readonly togglingIds = signal<ReadonlySet<number>>(new Set());

  isToggling(id: number): boolean {
    return this.togglingIds().has(id);
  }

  readonly statusOptions: ComboboxItems[] = [
    { label: 'ყველა', value: 'all' },
    { label: 'აქტიური', value: 'enabled' },
    { label: 'გამორთული', value: 'disabled' },
  ];

  readonly statusToString = (value: string) =>
    this.statusOptions.find((o) => o.value === value)?.label ?? '';

  readonly params = toSignal(this.route.queryParams, {
    initialValue: {} as Params,
  });

  readonly statusFilter = computed(() => {
    const enabled = this.params()['enabled'];
    return enabled === 'true' ? 'enabled' : enabled === 'false' ? 'disabled' : 'all';
  });

  private flattenTree(nodes: CategoryTreeNode[], ancestorIds: number[] = []): CategoryWithDepth[] {
    const parentId = ancestorIds.at(-1) ?? null;
    const depth = ancestorIds.length;
    let result: CategoryWithDepth[] = [];
    nodes.forEach((node) => {
      // Create a flat category object from tree node with depth
      const category: CategoryWithDepth = {
        id: node.id,
        name: node.name,
        slug: node.slug,
        parent_id: parentId,
        description: (node as any).description || null,
        display_order: (node as any).display_order || 0,
        enabled: (node as any).enabled !== undefined ? (node as any).enabled : true,
        image_url: (node as any).image_url || null,
        created_at: (node as any).created_at || '',
        updated_at: (node as any).updated_at || '',
        depth: depth,
        hasChildren: !!node.children?.length,
        ancestorIds,
      };
      result.push(category);

      if (node.children && node.children.length > 0) {
        result = result.concat(this.flattenTree(node.children, [...ancestorIds, node.id]));
      }
    });
    return result;
  }

  readonly allCategories = rxResource({
    defaultValue: [] as CategoryWithDepth[],
    stream: () => this.adminService.getAdminCategoryTree().pipe(
      map((response) => this.flattenTree(response.categories)),
    ),
  });

  readonly searchResponse = computed(() => {
    const params = this.params();
    let filtered = this.allCategories.value();

    // Search filter
    const query = params['query']?.toLowerCase();
    const id = params['id'];
    if (query) {
      filtered = filtered.filter((cat) =>
        cat.name.toLowerCase().includes(query) ||
        cat.slug.toLowerCase().includes(query)
      );
    } else if (id) {
      filtered = filtered.filter((cat) => cat.id === Number(id));
    } else {
      const expanded = this.expandedIds();
      filtered = filtered.filter((cat) => cat.ancestorIds.every((ancestorId) => expanded.has(ancestorId)));
    }

    // Status filter
    const enabled = params['enabled'];
    if (enabled === 'true') {
      filtered = filtered.filter((cat) => cat.enabled);
    } else if (enabled === 'false') {
      filtered = filtered.filter((cat) => !cat.enabled);
    }

    // Pagination
    const limit = Number(params['limit']) || 12;
    const offset = Number(params['offset']) || 0;
    const paginated = filtered.slice(offset, offset + limit);

    return {
      categories: paginated,
      total: filtered.length,
      limit,
      offset,
    };
  });

  readonly categories = computed(() => this.searchResponse().categories as CategoryWithDepth[]);
  readonly canReorder = computed(() => {
    const params = this.params();
    return !params['query'] && !params['id'] && !params['enabled'];
  });
  readonly siblingEdges = computed(() => {
    const groups = new Map<number | null, number[]>();
    for (const category of this.allCategories.value()) {
      const ids = groups.get(category.parent_id) ?? [];
      ids.push(category.id);
      groups.set(category.parent_id, ids);
    }
    const first = new Set<number>();
    const last = new Set<number>();
    for (const ids of groups.values()) {
      first.add(ids[0]);
      last.add(ids[ids.length - 1]);
    }
    return { first, last };
  });
  readonly totalCategories = computed(() => this.searchResponse().total);
  readonly currentPage = computed(() => {
    const offset = Number(this.params()['offset']) || 0;
    const limit = Number(this.params()['limit']) || 12;
    return Math.floor(offset / limit) + 1;
  });
  readonly totalPages = computed(() => {
    const limit = Number(this.params()['limit']) || 12;
    return Math.ceil(this.totalCategories() / limit);
  });
  readonly limit = computed(() => Number(this.params()['limit']) || 12);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);

  readonly showingFrom = computed(() => {
    const offset = this.offset();
    return Math.min(offset + 1, this.totalCategories());
  });

  readonly showingTo = computed(() => {
    const offset = this.offset();
    const limit = this.limit();
    return Math.min(offset + limit, this.totalCategories());
  });

  toggleExpanded(categoryId: number): void {
    this.expandedIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(categoryId)) next.add(categoryId);
      return next;
    });
  }

  moveCategory(category: CategoryWithDepth, direction: 'up' | 'down'): void {
    const list = this.allCategories.value();
    const start = list.findIndex((c) => c.id === category.id);
    if (start === -1) return;

    const blockEnd = (index: number) => {
      let end = index + 1;
      while (end < list.length && list[end].depth > list[index].depth) end++;
      return end;
    };
    const end = blockEnd(start);

    let reordered: CategoryWithDepth[];
    if (direction === 'up') {
      let prev = start - 1;
      while (prev >= 0 && list[prev].depth > category.depth) prev--;
      if (prev < 0 || list[prev].depth !== category.depth) return;
      reordered = [
        ...list.slice(0, prev),
        ...list.slice(start, end),
        ...list.slice(prev, start),
        ...list.slice(end),
      ];
    } else {
      if (end >= list.length || list[end].depth !== category.depth) return;
      const nextEnd = blockEnd(end);
      reordered = [
        ...list.slice(0, start),
        ...list.slice(end, nextEnd),
        ...list.slice(start, end),
        ...list.slice(nextEnd),
      ];
    }

    const previousTops = this.rowTops();
    this.allCategories.set(reordered);
    afterNextRender({ write: () => this.animateRows(previousTops) }, { injector: this.injector });

    this.adminService
      .moveCategory(category.id, direction)
      .pipe(
        catchError((error) => {
          this.toastService.add('შეცდომა', error.error?.message ?? 'პოზიციის შეცვლა ვერ მოხერხდა', 3000, 'error');
          this.allCategories.reload();
          return of(null);
        }),
      )
      .subscribe();
  }

  private rowElements(): HTMLElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('tr[data-category-id]'));
  }

  private rowTops(): Map<string, number> {
    return new Map(this.rowElements().map((row) => [row.dataset['categoryId']!, row.getBoundingClientRect().top]));
  }

  private animateRows(previousTops: Map<string, number>): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    for (const row of this.rowElements()) {
      const previousTop = previousTops.get(row.dataset['categoryId']!);
      if (previousTop === undefined) continue;
      const offset = previousTop - row.getBoundingClientRect().top;
      if (offset === 0) continue;
      row.animate([{ transform: `translateY(${offset}px)` }, { transform: 'translateY(0)' }], {
        duration: 300,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    }
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);

    clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      const isNumeric = /^\d+$/.test(value);
      this.updateQueryParams({
        query: isNumeric ? undefined : value || undefined,
        id: isNumeric ? value : undefined,
      });
    }, 400);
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
    this.updateQueryParams({ query: undefined, id: undefined });
  }

  private updateQueryParams(
    params: Record<string, string | number | undefined>,
  ): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
    });
  }

  openDeleteModal(categoryId: number): void {
    this.categoryToDelete.set(categoryId);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) return;
    this.isDeleteModalOpen.set(false);
    this.categoryToDelete.set(null);
  }

  confirmDelete(): void {
    const categoryId = this.categoryToDelete();
    if (categoryId === null || this.isDeleting()) return;

    this.isDeleting.set(true);
    let toastParams: [string, string, number, 'success' | 'error'] | null =
      null;

    this.adminService
      .deleteCategory(categoryId)
      .pipe(
        tap(() => {
          toastParams = [
            'წარმატება',
            'კატეგორია წარმატებით წაიშალა',
            3000,
            'success',
          ];
          this.allCategories.reload();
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

  toggleCategoryStatus(categoryId: number, currentStatus: boolean): void {
    if (this.isToggling(categoryId)) return;
    this.togglingIds.update((ids) => new Set(ids).add(categoryId));
    let toastParams: [string, string, number, 'success' | 'error'] | null =
      null;

    this.adminService
      .updateCategory(categoryId, { enabled: !currentStatus } as any)
      .pipe(
        tap(() => {
          toastParams = [
            'წარმატება',
            currentStatus ? 'კატეგორია გამორთულია' : 'კატეგორია ჩართულია',
            3000,
            'success',
          ];
          this.allCategories.reload();
        }),
        catchError((error) => {
          toastParams = ['შეცდომა', error.error.message, 3000, 'error'];
          this.allCategories.reload();
          return of(null);
        }),
        finalize(() => {
          if (toastParams) {
            this.toastService.add(...toastParams);
          }
          this.togglingIds.update((ids) => {
            const next = new Set(ids);
            next.delete(categoryId);
            return next;
          });
        }),
      )
      .subscribe();
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  }
}
