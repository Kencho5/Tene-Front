import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  OnInit,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ProductsService } from '@core/services/products/products.service';
import { CategoriesService } from '@core/services/categories/categories.service';
import { catchError, map } from 'rxjs';
import { of } from 'rxjs';
import { ProductCardComponent } from '@shared/components/ui/product-card/product-card.component';
import { SharedModule } from '@shared/shared.module';
import { productTopCategoryCards, productBrandCards } from '@utils/productsCards';
import { SeoService } from '@core/services/seo/seo.service';
import { SchemaService } from '@core/services/seo/schema.service';
import { SITE_ORIGIN, STORE_INFO } from '@utils/store-info';
import { DragScrollDirective } from '@core/directives/drag-scroll.directive';
import { CategoryTreeNode } from '@core/interfaces/categories.interface';
import { ProductResponse } from '@core/interfaces/products.interface';
import { SlidersService } from '@core/services/sliders/sliders.service';
import { Slider } from '@core/interfaces/admin/sliders.interface';
import { HeroSliderComponent } from '@shared/components/hero-slider/hero-slider.component';

@Component({
  selector: 'app-products',
  imports: [SharedModule, ProductCardComponent, DragScrollDirective, HeroSliderComponent],
  templateUrl: './products.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .hide-scrollbar::-webkit-scrollbar {
      display: none;
    }
  `,
})
export class ProductsComponent implements OnInit {
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly seoService = inject(SeoService);
  private readonly schemaService = inject(SchemaService);
  private readonly slidersService = inject(SlidersService);

  readonly sliders = rxResource({
    defaultValue: [] as Slider[],
    stream: () => this.slidersService.getSliders().pipe(catchError(() => of([] as Slider[]))),
  });

  readonly productTopCategoryCards = productTopCategoryCards;
  readonly productBrandCards = productBrandCards;
  readonly scrollStates = signal<Record<string, boolean>>({});

  readonly categoriesTree = rxResource({
    defaultValue: [] as CategoryTreeNode[],
    stream: () =>
      this.categoriesService.getCategoryTree().pipe(
        map((res) => res.categories),
        catchError(() => of([] as CategoryTreeNode[])),
      ),
  });

  readonly topLevelCategories = computed(() => {
    return this.categoriesTree.value();
  });

  readonly topProductsResource = rxResource({
    defaultValue: [] as ProductResponse[],
    stream: () =>
      this.productsService.getTopProducts().pipe(catchError(() => of([] as ProductResponse[]))),
  });

  readonly products = computed(() => this.topProductsResource.value());

  ngOnInit(): void {
    this.seoService.setMetaTags({
      title: 'ტენეს USB კაბელები და დამტენები | თბილისში 1 საათში მოგიტანთ',
      description:
        'ტენეს USB კაბელები, სწრაფი დამტენები, ყურსასმენები და მობილურის აქსესუარები. მაღაზია თბილისში, სოხუმის ქუჩა 4/6ა. მიწოდება მთელ საქართველოში.',
      url: 'https://tene.ge/',
      type: 'website',
      keywords:
        'USB კაბელი ფასი, Type-C კაბელი ყიდვა, Lightning კაბელი, სწრაფი დამტენი, ყურსასმენი, მობილური აქსესუარები, ტექნიკის კატალოგი, Tene',
    });

    this.schemaService.clearSchemas();
    this.schemaService.addWebsiteSchema({ name: 'Tene', url: SITE_ORIGIN });
    this.schemaService.addOrganizationSchema({
      name: 'Tene',
      url: SITE_ORIGIN,
      logo: `${SITE_ORIGIN}/logo.svg`,
      description: 'ქართული ბრენდი ტენე ყიდის USB კაბელებს, დამტენებს და მობილურის აქსესუარებს.',
      address: {
        locality: STORE_INFO.city,
        country: 'GE',
        streetAddress: STORE_INFO.streetAddress,
      },
      contactPoint: { telephone: STORE_INFO.phone, contactType: 'customer service' },
      sameAs: STORE_INFO.sameAs,
    });
  }

  scrollLeft(element: HTMLElement) {
    element.scrollBy({ left: -300, behavior: 'smooth' });
  }

  scrollRight(element: HTMLElement) {
    element.scrollBy({ left: 300, behavior: 'smooth' });
  }

  onScroll(element: HTMLElement, sectionId: string) {
    this.scrollStates.update((states) => ({
      ...states,
      [sectionId]: element.scrollLeft > 0,
    }));
  }

  canScrollLeft(sectionId: string): boolean {
    return this.scrollStates()[sectionId] || false;
  }

  getBrandGradient(color: string): string {
    const gradients: Record<string, string> = {
      cream: 'linear-gradient(270deg, rgba(247, 193, 82, 0.45) 0%, transparent 50%)',
      pear: 'linear-gradient(270deg, rgba(243, 249, 144, 0.5) 0%, transparent 50%)',
      info: 'linear-gradient(270deg, rgba(2, 132, 199, 0.45) 0%, transparent 50%)',
    };
    return gradients[color] || gradients['cream'];
  }
}
