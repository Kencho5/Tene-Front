import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { catchError, finalize, Observable, of, tap } from 'rxjs';
import { AdminService } from '@core/services/admin/admin.service';
import { ToastService } from '@core/services/toast.service';
import { CableType, CableVariant } from '@core/interfaces/admin/cable-types.interface';

interface DeleteTarget {
  kind: 'type' | 'variant';
  typeId: number;
  variantId: number | null;
  type: CableType | null;
}

@Component({
  selector: 'app-admin-cable-types',
  imports: [
    RouterLink,
    PaginationComponent,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmInputImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmTableImports,
    HlmTooltipImports,
  ],
  templateUrl: './admin-cable-types.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCableTypesComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);
  private debounceTimer?: number;

  readonly searchQuery = signal<string>('');
  readonly expandedTypes = signal<Set<number>>(new Set());

  readonly isDeleteOpen = signal(false);
  readonly isDeleting = signal(false);
  readonly deleteTarget = signal<DeleteTarget | null>(null);

  readonly params = toSignal(this.route.queryParams, {
    initialValue: {} as Params,
  });

  readonly cableTypesResource = rxResource({
    defaultValue: [] as CableType[],
    stream: () => this.adminService.getCableTypes(),
  });

  readonly sortedTypes = computed<CableType[]>(() =>
    [...this.cableTypesResource.value()]
      .map((t) => ({
        ...t,
        variants: [...t.variants].sort(
          (a, b) => a.watts - b.watts || a.length_cm - b.length_cm,
        ),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );

  readonly searchResponse = computed(() => {
    const params = this.params();
    let filtered = this.sortedTypes();

    const query = params['query']?.toLowerCase();
    const id = params['id'];
    if (query) {
      filtered = filtered.filter((t) => t.name.toLowerCase().includes(query));
    } else if (id) {
      filtered = filtered.filter((t) => t.id === Number(id));
    }

    const limit = Number(params['limit']) || 12;
    const offset = Number(params['offset']) || 0;
    const paginated = filtered.slice(offset, offset + limit);

    return {
      types: paginated,
      total: filtered.length,
      totalVariants: filtered.reduce((sum, t) => sum + t.variants.length, 0),
      limit,
      offset,
    };
  });

  readonly types = computed(() => this.searchResponse().types);
  readonly totalTypes = computed(() => this.searchResponse().total);
  readonly totalVariants = computed(() => this.searchResponse().totalVariants);
  readonly currentPage = computed(() => {
    const offset = Number(this.params()['offset']) || 0;
    const limit = Number(this.params()['limit']) || 12;
    return Math.floor(offset / limit) + 1;
  });
  readonly totalPages = computed(() => {
    const limit = Number(this.params()['limit']) || 12;
    return Math.ceil(this.totalTypes() / limit);
  });
  readonly limit = computed(() => Number(this.params()['limit']) || 12);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);

  readonly showingFrom = computed(() => {
    const offset = this.offset();
    return Math.min(offset + 1, this.totalTypes());
  });

  readonly showingTo = computed(() => {
    const offset = this.offset();
    const limit = this.limit();
    return Math.min(offset + limit, this.totalTypes());
  });

  isExpanded(typeId: number): boolean {
    return this.expandedTypes().has(typeId);
  }

  toggleType(typeId: number): void {
    this.expandedTypes.update((set) => {
      const next = new Set(set);
      if (next.has(typeId)) next.delete(typeId);
      else next.add(typeId);
      return next;
    });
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
        offset: 0,
      });
    }, 400);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.updateQueryParams({ query: undefined, id: undefined, offset: 0 });
  }

  private updateQueryParams(params: Record<string, string | number | undefined>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      queryParamsHandling: 'merge',
    });
  }

  openVariantDeleteModal(typeId: number, variant: CableVariant): void {
    this.deleteTarget.set({ kind: 'variant', typeId, variantId: variant.id, type: null });
    this.isDeleteOpen.set(true);
  }

  openTypeDeleteModal(type: CableType): void {
    this.deleteTarget.set({ kind: 'type', typeId: type.id, variantId: null, type });
    this.isDeleteOpen.set(true);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) return;
    this.isDeleteOpen.set(false);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target || this.isDeleting()) return;

    const isType = target.kind === 'type';
    const request: Observable<unknown> = isType
      ? this.adminService.deleteCableType(target.typeId)
      : this.adminService.deleteCableVariant(target.typeId, target.variantId!);

    let toastParams: [string, string, number, 'success' | 'error'] | null = null;
    this.isDeleting.set(true);

    request
      .pipe(
        tap(() => {
          toastParams = [
            'წარმატება',
            isType ? 'კაბელის ტიპი წაიშალა' : 'ვარიანტი წარმატებით წაიშალა',
            3000,
            'success',
          ];
          this.cableTypesResource.reload();
        }),
        catchError((error) => {
          toastParams = [
            'შეცდომა',
            error.error?.message || (isType ? 'ტიპის წაშლა ვერ მოხერხდა' : 'ვარიანტის წაშლა ვერ მოხერხდა'),
            3000,
            'error',
          ];
          return of(null);
        }),
        finalize(() => {
          if (toastParams) this.toastService.add(...toastParams);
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

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  }
}
