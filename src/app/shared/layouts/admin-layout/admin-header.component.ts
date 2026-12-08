import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Location } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChevronDown,
  lucideChevronLeft,
  lucideHouse,
  lucideLogOut,
  lucideMenu,
  lucideMoon,
  lucideSun,
} from '@ng-icons/lucide';
import { BrnAutocomplete } from '@spartan-ng/brain/autocomplete';
import { HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmKbdImports } from '@spartan-ng/helm/kbd';
import { HlmSidebarService } from '@spartan-ng/helm/sidebar';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { User } from '@core/interfaces/auth.interface';
import { AdminThemeService } from '@core/services/admin/admin-theme.service';
import { AdminNavItem, AdminNavSection } from './admin-nav';
import { AdminNavIconComponent } from './admin-nav-icon.component';

interface SearchResult extends AdminNavItem {
  section: string;
}

@Component({
  selector: 'app-admin-header',
  imports: [
    RouterLink,
    NgIcon,
    HlmButton,
    HlmAutocompleteImports,
    HlmAvatarImports,
    HlmDropdownMenuImports,
    HlmInputGroupImports,
    HlmKbdImports,
    HlmTooltipImports,
    AdminNavIconComponent,
  ],
  providers: [
    provideIcons({
      lucideChevronDown,
      lucideChevronLeft,
      lucideHouse,
      lucideLogOut,
      lucideMenu,
      lucideMoon,
      lucideSun,
    }),
  ],
  templateUrl: './admin-header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block shrink-0',
    '(document:keydown)': 'onDocumentKeydown($event)',
  },
})
export class AdminHeaderComponent {
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly document = inject(DOCUMENT);
  protected readonly theme = inject(AdminThemeService);
  protected readonly sidebar = inject(HlmSidebarService);

  readonly sections = input.required<AdminNavSection[]>();
  readonly user = input<User | null>(null);
  readonly logout = output<void>();

  private readonly autocomplete = viewChild(BrnAutocomplete);

  protected readonly query = signal('');

  protected readonly initial = computed(() => this.user()?.name?.charAt(0).toUpperCase() ?? '');

  protected readonly results = computed<SearchResult[]>(() => {
    const term = this.query().trim().toLowerCase();
    return this.sections()
      .flatMap((section) => section.items.map((item) => ({ ...item, section: section.title ?? '' })))
      .filter((item) => !term || item.label.toLowerCase().includes(term));
  });

  protected readonly resultToString = (result: SearchResult) => result.label;

  protected select(result: SearchResult | null | undefined): void {
    if (!result) return;
    this.router.navigateByUrl(result.route);
    this.autocomplete()?.resetValue();
    this.query.set('');
    this.searchInput()?.blur();
  }

  protected goBack(): void {
    this.location.back();
  }

  protected onDocumentKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const el = this.searchInput();
      el?.focus();
      el?.select();
    }
  }

  private searchInput(): HTMLInputElement | null {
    return this.document.getElementById('admin-search') as HTMLInputElement | null;
  }
}
