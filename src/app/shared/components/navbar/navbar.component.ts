import { Component, computed, HostListener, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { SharedModule } from '../../shared.module';
import { AuthService } from '@core/services/auth/auth-service.service';
import { CartService } from '@core/services/products/cart.service';
import { CategoriesService } from '@core/services/categories/categories.service';
import {
  CategoryTreeNode,
  CategoryTreeResponse,
} from '@core/interfaces/categories.interface';
import { SearchBarComponent } from '../search-bar/search-bar.component';
import { MenuContentComponent } from './menu-content/menu-content.component';
import { DragScrollDirective } from '@core/directives/drag-scroll.directive';
import { affiliateUrl, partnerUrl } from '@utils/navUrls';

@Component({
  selector: 'app-navbar',
  imports: [SharedModule, SearchBarComponent, MenuContentComponent, DragScrollDirective],
  templateUrl: './navbar.component.html',
  styles: `
    @keyframes skeleton-shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }

    .shimmer {
      background: linear-gradient(90deg, rgba(255,255,255,0.12) 25%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0.12) 75%);
      background-size: 200% 100%;
      animation: skeleton-shimmer 1.5s ease-in-out infinite;
    }
  `,
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);
  private readonly categoriesService = inject(CategoriesService);

  readonly showCategories = input(false);

  readonly affiliateUrl = computed(() => affiliateUrl(this.authService.isPartner()));
  readonly partnerUrl = computed(() =>
    partnerUrl(this.authService.isAuthenticated(), this.authService.isPartner()),
  );
  readonly accountLabel = computed(() => (this.authService.isPartner() ? 'პარტნიორი' : 'პროფილი'));

  readonly menuOpen = signal(false);

  toggleMenu(event: Event) {
    event.stopPropagation();
    this.menuOpen.update((value) => !value);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.menuOpen.set(false);
  }

  readonly categories = rxResource({
    defaultValue: {} as CategoryTreeResponse,
    params: () => true,
    stream: () => this.categoriesService.getCategoryTree(),
  });

  readonly sortedCategories = computed<CategoryTreeNode[]>(() => {
    return this.categories.value().categories ?? [];
  });
}
