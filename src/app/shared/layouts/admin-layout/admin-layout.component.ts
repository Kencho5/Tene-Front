import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { OverlayContainer } from '@angular/cdk/overlay';
import { RouterOutlet } from '@angular/router';
import { AuthService } from '@core/services/auth/auth-service.service';
import { LoadingService } from '@core/services/loading.service';
import { AdminThemeService } from '@core/services/admin/admin-theme.service';
import { HlmSidebarImports, HlmSidebarService, provideHlmSidebarConfig } from '@spartan-ng/helm/sidebar';
import { SpinnerComponent } from '@shared/components/ui/spinner/spinner.component';
import {
  ADMIN_NAV_SECTIONS,
  AdminNavSection,
  LOGISTICS_ROUTES,
  OPERATOR_ROUTES,
  PARTNER_NAV_SECTIONS,
} from './admin-nav';
import { AdminSidebarComponent } from './admin-sidebar.component';
import { AdminHeaderComponent } from './admin-header.component';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, SpinnerComponent, HlmSidebarImports, AdminSidebarComponent, AdminHeaderComponent],
  providers: [
    provideHlmSidebarConfig({
      sidebarWidth: '15.5rem',
      mobileBreakpoint: '1023px',
      sidebarCookieName: 'admin_sidebar',
      closeMobileSidebarOnMenuButtonClick: true,
    }),
    HlmSidebarService,
  ],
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

  protected readonly navSections = computed<AdminNavSection[]>(() => {
    if (this.authService.isAdmin()) {
      return ADMIN_NAV_SECTIONS;
    }
    if (this.authService.isPartner()) {
      return PARTNER_NAV_SECTIONS;
    }
    const allowed = this.authService.isLogistics() ? LOGISTICS_ROUTES : OPERATOR_ROUTES;
    return ADMIN_NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) => allowed.has(item.route)),
    })).filter((section) => section.items.length > 0);
  });

  protected readonly stylesReady = signal(false);

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    this.loadStyles(inject(DOCUMENT));
    const overlay = inject(OverlayContainer).getContainerElement();
    effect(() => overlay.classList.toggle('admin-dark', this.theme.dark()));
    inject(DestroyRef).onDestroy(() => overlay.classList.remove('admin-dark'));
  }

  private loadStyles(document: Document): void {
    let link = document.getElementById('admin-styles') as HTMLLinkElement | null;
    if (link?.sheet) {
      this.stylesReady.set(true);
      return;
    }
    if (!link) {
      link = document.createElement('link');
      link.id = 'admin-styles';
      link.rel = 'stylesheet';
      link.href = 'admin.css';
      document.head.appendChild(link);
    }
    const ready = () => this.stylesReady.set(true);
    link.addEventListener('load', ready, { once: true });
    link.addEventListener('error', ready, { once: true });
  }

  protected logout(): void {
    this.authService.logout();
  }
}
