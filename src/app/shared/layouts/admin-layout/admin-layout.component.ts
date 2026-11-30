import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '@core/services/auth/auth-service.service';
import { LoadingService } from '@core/services/loading.service';
import { AdminThemeService } from '@core/services/admin/admin-theme.service';
import { SpinnerComponent } from '@shared/components/ui/spinner/spinner.component';
import { ADMIN_NAV_SECTIONS, AdminNavSection, LOGISTICS_ROUTES, OPERATOR_ROUTES } from './admin-nav';
import { AdminSidebarComponent } from './admin-sidebar.component';
import { AdminHeaderComponent } from './admin-header.component';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, SpinnerComponent, AdminSidebarComponent, AdminHeaderComponent],
  templateUrl: './admin-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'admin-theme',
    '[class.admin-dark]': 'theme.dark()',
  },
})
export class AdminLayoutComponent {
  private readonly authService = inject(AuthService);
  protected readonly loadingService = inject(LoadingService);
  protected readonly theme = inject(AdminThemeService);

  protected readonly user = this.authService.user;
  protected readonly sidebarCollapsed = signal(false);
  protected readonly mobileSidebarOpen = signal(false);

  protected readonly navSections = computed<AdminNavSection[]>(() => {
    if (this.authService.isAdmin()) {
      return ADMIN_NAV_SECTIONS;
    }
    const allowed = this.authService.isLogistics() ? LOGISTICS_ROUTES : OPERATOR_ROUTES;
    return ADMIN_NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) => allowed.has(item.route)),
    })).filter((section) => section.items.length > 0);
  });
  protected logout(): void {
    this.authService.logout();
  }
}
