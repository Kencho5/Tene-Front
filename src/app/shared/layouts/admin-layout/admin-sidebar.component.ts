import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideX } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSidebarImports, HlmSidebarService } from '@spartan-ng/helm/sidebar';
import { AdminNavSection } from './admin-nav';
import { AdminNavIconComponent } from './admin-nav-icon.component';

@Component({
  selector: 'app-admin-sidebar',
  imports: [
    RouterLink,
    RouterLinkActive,
    NgOptimizedImage,
    NgIcon,
    HlmButton,
    HlmSidebarImports,
    AdminNavIconComponent,
  ],
  providers: [provideIcons({ lucideChevronDown, lucideX })],
  templateUrl: './admin-sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
})
export class AdminSidebarComponent {
  protected readonly sidebar = inject(HlmSidebarService);

  readonly sections = input.required<AdminNavSection[]>();
}
