import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { AdminService } from '@core/services/admin/admin.service';
import { ToastService } from '@core/services/toast.service';
import { PaginationComponent } from '@shared/components/ui/pagination/pagination.component';
import { SharedModule } from '@shared/shared.module';
import { catchError, finalize, of, tap } from 'rxjs';
import { UserRole } from '@core/interfaces/admin/users.interface';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';

@Component({
  selector: 'app-admin-users',
  imports: [
    SharedModule,
    PaginationComponent,
    HlmAlertDialogImports,
    HlmAvatarImports,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmTableImports,
    HlmTooltipImports,
  ],
  templateUrl: './admin-users.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsersComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly adminService = inject(AdminService);
  private readonly toastService = inject(ToastService);
  private debounceTimer?: number;

  readonly searchQuery = signal<string>('');
  readonly isDeleteModalOpen = signal<boolean>(false);
  readonly userToDelete = signal<number | null>(null);
  readonly updatingRole = signal<number | null>(null);
  readonly isDeleting = signal<boolean>(false);

  readonly roleOptions: ComboboxItems[] = [
    { label: 'მომხმარებელი', value: 'user' },
    { label: 'ოპერატორი', value: 'operator' },
    { label: 'ლოჯისტიკა', value: 'logistics' },
    { label: 'პარტნიორი', value: 'partner' },
    { label: 'ადმინი', value: 'admin' },
  ];

  readonly roleToString = (value: string) =>
    this.roleOptions.find((option) => option.value === value)?.label ?? '';

  readonly params = toSignal(this.route.queryParams, {
    initialValue: {} as Params,
  });

  readonly searchResponse = rxResource({
    defaultValue: { users: [], total: 0, limit: 0, offset: 0 },
    params: () => new URLSearchParams(this.params()).toString(),
    stream: ({ params }) => this.adminService.searchUsers(params),
  });

  readonly users = computed(() => this.searchResponse.value().users);
  readonly totalUsers = computed(() => this.searchResponse.value().total);
  readonly currentPage = computed(() => {
    const offset = Number(this.params()['offset']) || 0;
    const limit = Number(this.params()['limit']) || 12;
    return Math.floor(offset / limit) + 1;
  });
  readonly totalPages = computed(() => {
    const limit = Number(this.params()['limit']) || 12;
    return Math.ceil(this.totalUsers() / limit);
  });
  readonly limit = computed(() => Number(this.params()['limit']) || 12);
  readonly offset = computed(() => Number(this.params()['offset']) || 0);

  readonly showingFrom = computed(() => {
    const offset = this.offset();
    return Math.min(offset + 1, this.totalUsers());
  });

  readonly showingTo = computed(() => {
    const offset = this.offset();
    const limit = this.limit();
    return Math.min(offset + limit, this.totalUsers());
  });

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);

    clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      const isNumeric = /^\d+$/.test(value);
      this.updateQueryParams({
        email: isNumeric ? undefined : value || undefined,
        id: isNumeric ? value : undefined,
      });
    }, 400);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.updateQueryParams({ email: undefined, id: undefined });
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

  openDeleteModal(userId: number): void {
    this.userToDelete.set(userId);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    if (this.isDeleting()) return;
    this.isDeleteModalOpen.set(false);
    this.userToDelete.set(null);
  }

  confirmDelete(): void {
    const userId = this.userToDelete();
    if (userId === null || this.isDeleting()) return;

    let toastParams: [string, string, number, 'success' | 'error'] | null =
      null;

    this.isDeleting.set(true);
    this.adminService
      .deleteUser(userId)
      .pipe(
        tap(() => {
          toastParams = [
            'წარმატება',
            'მომხმარებელი წარმატებით წაიშალა',
            3000,
            'success',
          ];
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

  onRoleChange(userId: number, newRole: string | undefined): void {
    if (!newRole) return;

    this.updatingRole.set(userId);

    let toastParams: [string, string, number, 'success' | 'error'] | null =
      null;

    this.adminService
      .updateUser(userId, { role: newRole as UserRole })
      .pipe(
        tap(() => {
          toastParams = [
            'წარმატება',
            'როლი წარმატებით განახლდა',
            3000,
            'success',
          ];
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
          this.updatingRole.set(null);
        }),
      )
      .subscribe();
  }

  onPageChange(page: number): void {
    const offset = (page - 1) * this.limit();
    this.updateQueryParams({ offset, limit: this.limit() });
  }

  onLimitChange(value: string): void {
    this.updateQueryParams({ limit: value || '12', offset: 0 });
  }

  getRoleLabel(role: UserRole): string {
    if (role === 'admin') return 'ადმინისტრატორი';
    if (role === 'operator') return 'ოპერატორი';
    if (role === 'logistics') return 'ლოჯისტიკა';
    if (role === 'partner') return 'პარტნიორი';
    return 'მომხმარებელი';
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  }
}
