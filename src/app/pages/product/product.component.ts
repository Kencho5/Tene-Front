import {
  Component,
  inject,
  signal,
  computed,
  input,
  effect,
  linkedSignal,
  ChangeDetectionStrategy,
  PLATFORM_ID,
  viewChild,
  ElementRef,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SharedModule } from '@shared/shared.module';
import { ProductsService } from '@core/services/products/products.service';
import { catchError, of, map } from 'rxjs';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { CartItem, ProductResponse, ProductImage } from '@core/interfaces/products.interface';
import { ComboOffer } from '@core/interfaces/combo-offers.interface';
import { defaultComboImage, newComboGroupId, priceCombo } from '@utils/combo';
import { ImageComponent } from '@shared/components/ui/image/image.component';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/ui/breadcrumb/breadcrumb.component';
import { CartService } from '@core/services/products/cart.service';
import { SeoService } from '@core/services/seo/seo.service';
import { SchemaService } from '@core/services/seo/schema.service';
import { getProductImageBaseUrl, getProductImageUrl } from '@utils/product-image-url';
import { calculateDiscount } from '@utils/discountedPrice';
import { getColorLabel } from '@utils/colors';
import { CategoriesService } from '@core/services/categories/categories.service';
import { CategoryTreeNode } from '@core/interfaces/categories.interface';
import { DragScrollDirective } from '@core/directives/drag-scroll.directive';
import { ProductCardComponent } from '@shared/components/ui/product-card/product-card.component';
import { ProductCardSkeletonComponent } from '@shared/components/ui/product-card-skeleton/product-card-skeleton.component';
import { AuthService } from '@core/services/auth/auth-service.service';
import { PartnerService } from '@core/services/partner/partner.service';
import {
  LightboxComponent,
  LightboxImage,
} from '@shared/components/ui/lightbox/lightbox.component';
import { CableType, CableVariant } from '@core/interfaces/admin/cable-types.interface';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ProductPoliciesComponent } from './product-policies/product-policies.component';
import { ReferralQuoteRequest } from '@core/interfaces/referral.interface';
import { ReferralService } from '@core/services/referral/referral.service';
import {
  normalizeReferralCode,
  ReferralCodeService,
} from '@core/services/referral/referral-code.service';
import { ReferralCodeComponent } from '@shared/components/referral-code/referral-code.component';
import { errorMessage } from '@utils/companies';

type TabName = 'specifications' | 'description';

@Component({
  selector: 'app-product',
  imports: [
    SharedModule,
    ImageComponent,
    BreadcrumbComponent,
    ProductCardComponent,
    ProductCardSkeletonComponent,
    DragScrollDirective,
    LightboxComponent,
    ProductPoliciesComponent,
    ReferralCodeComponent,
  ],
  templateUrl: './product.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductComponent {
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly cartService = inject(CartService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly partnerService = inject(PartnerService);
  private readonly referralService = inject(ReferralService);
  private readonly referralCodeService = inject(ReferralCodeService);

  readonly isAdmin = this.authService.isAdmin;
  readonly isPartner = this.authService.isPartner;
  readonly partnerPricing = computed(() => {
    const product = this.product();
    return this.isPartner() && product
      ? this.partnerService.pricingFor(product.data.id, this.finalPrice())
      : null;
  });

  readonly queryParams = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly categoryTree = rxResource({
    defaultValue: [] as CategoryTreeNode[],
    stream: () =>
      this.categoriesService.getCategoryTree().pipe(
        map((res) => res.categories),
        catchError(() => of([] as CategoryTreeNode[])),
      ),
  });
  private readonly seoService = inject(SeoService);
  private readonly schemaService = inject(SchemaService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly product_id = input.required<string>();
  readonly slug = input.required<string>();

  readonly productResource = rxResource({
    defaultValue: null as ProductResponse | null,
    params: () => this.product_id(),
    stream: ({ params: productId }) => {
      if (!productId) return of(null as ProductResponse | null);
      return this.productsService.getProduct(productId).pipe(
        catchError((error) => {
          console.error('Failed to load product:', error);
          this.router.navigate(['/404'], { replaceUrl: true });
          return of(null as ProductResponse | null);
        }),
      );
    },
  });

  readonly product = computed(() => this.productResource.value());

  private readonly ginventorIds: Record<string, number> = {
    'a1d3d079-530b-416d-8ea6-62c1794eef71': 39637,
  };

  readonly installmentUrl = computed(() => {
    const ginventorId = this.ginventorIds[this.product_id()];
    return ginventorId ? `https://ginventor.ge/product.php?id=${ginventorId}&buy` : null;
  });

  readonly imageLoading = signal(true);
  readonly selectedColor = signal<string | null>(null);
  readonly selectedImageId = signal<string | null>(null);
  readonly quantity = signal(1);
  readonly activeTab = signal<TabName>('specifications');
  readonly swipeOffset = signal(0);
  readonly lightboxOpen = signal(false);

  readonly cableTypeResource = rxResource({
    defaultValue: null as CableType | null,
    params: () => this.product()?.data.cable_type_id ?? null,
    stream: ({ params: typeId }) => {
      if (!typeId) return of(null as CableType | null);
      return this.productsService.getCableType(typeId).pipe(
        catchError(() => of(null as CableType | null)),
      );
    },
  });

  readonly cableType = computed(() => this.cableTypeResource.value());

  readonly isCable = computed(() => this.product()?.data.cable_type_id != null);

  readonly cableVariants = computed<CableVariant[]>(() => {
    const type = this.cableType();
    if (!type) return [];
    return [...type.variants].sort(
      (a, b) => a.watts - b.watts || a.length_cm - b.length_cm,
    );
  });

  readonly cableWattsOptions = computed<number[]>(() =>
    [...new Set(this.cableVariants().map((v) => v.watts))].sort((a, b) => a - b),
  );

  readonly selectedWatts = signal<number | null>(null);

  readonly cableLengths = computed<number[]>(() => {
    const watts = this.selectedWatts();
    if (watts === null) return [];
    return this.cableVariants()
      .filter((v) => v.watts === watts)
      .map((v) => v.length_cm)
      .sort((a, b) => a - b);
  });

  readonly selectedLengthIdx = signal<number | null>(null);

  readonly lengthError = signal<boolean>(false);

  readonly lengthSection = viewChild<ElementRef<HTMLElement>>('lengthSection');

  readonly sliderLengths = computed<number[]>(() => [0, ...this.cableLengths()]);

  readonly sliderIdx = computed<number>(() => {
    const idx = this.selectedLengthIdx();
    return idx === null ? 0 : idx + 1;
  });

  readonly hasSelectedLength = computed<boolean>(() => this.selectedLengthIdx() !== null);

  readonly selectedVariant = computed<CableVariant | null>(() => {
    const watts = this.selectedWatts();
    const lengths = this.cableLengths();
    const idx = this.selectedLengthIdx();
    if (watts === null || lengths.length === 0 || idx === null) return null;
    const length = lengths[Math.min(idx, lengths.length - 1)];
    return this.cableVariants().find((v) => v.watts === watts && v.length_cm === length) ?? null;
  });

  readonly priceVariant = computed<CableVariant | null>(() => {
    const watts = this.selectedWatts();
    const lengths = this.cableLengths();
    if (watts === null || lengths.length === 0) return null;
    const idx = this.selectedLengthIdx() ?? 0;
    const length = lengths[Math.min(idx, lengths.length - 1)];
    return this.cableVariants().find((v) => v.watts === watts && v.length_cm === length) ?? null;
  });

  readonly cableConfig = computed(() => {
    const v = this.selectedVariant();
    if (!v) return null;
    return {
      variantId: v.id,
      cableTypeId: v.cable_type_id,
      watts: v.watts,
      lengthCm: v.length_cm,
      price: Number(v.price),
      warranty: v.warranty_months === 1 ? '1 თვე' : `${v.warranty_months} თვე`,
    };
  });

  private touchStartX = 0;
  private touchStartY = 0;
  private isSwiping = false;

  readonly currentImageIndex = computed(() => {
    const images = this.colorImages();
    const currentId = this.selectedImageId();
    return images.findIndex((img) => img.image_uuid === currentId);
  });

  readonly lightboxImages = computed<LightboxImage[]>(() => {
    const product = this.product();
    const images = this.colorImages();
    if (!product || !images.length) return [];

    return images.map((img) => ({
      id: img.image_uuid,
      src: getProductImageUrl(product.data.id, img.image_uuid, img.extension),
      alt: product.data.name + ' - ' + img.color,
    }));
  });

  readonly canGoPrev = computed(() => this.currentImageIndex() > 0);
  readonly canGoNext = computed(() => {
    const images = this.colorImages();
    return this.currentImageIndex() < images.length - 1;
  });

  readonly relatedProducts = rxResource({
    defaultValue: [] as ProductResponse[],
    params: () => this.product()?.data.id,
    stream: ({ params: productId }) => {
      if (!productId) return of([] as ProductResponse[]);
      return this.productsService
        .getRelatedProducts(productId)
        .pipe(catchError(() => of([] as ProductResponse[])));
    },
  });

  readonly selectedImageQuantity = computed(() => {
    return this.displayImage()?.quantity ?? 0;
  });

  readonly comboOffersResource = rxResource({
    defaultValue: [] as ComboOffer[],
    params: () => this.product()?.data.id,
    stream: ({ params: productId }) => {
      if (!productId) return of([] as ComboOffer[]);
      return this.productsService
        .getComboOffers(productId)
        .pipe(catchError(() => of([] as ComboOffer[])));
    },
  });

  readonly comboExcluded = signal<Record<number, string[]>>({});

  readonly comboViews = computed(() => {
    const offers = this.comboOffersResource.value();
    const mainRegular = this.finalPrice();
    const excluded = this.comboExcluded();
    const visible = this.isCable()
      ? offers.filter((o) => o.pricing_type === 'addon_price')
      : offers;

    return visible
      .map((offer) => {
        const isBundle = offer.pricing_type === 'bundle_price';
        const removed = excluded[offer.id] ?? [];
        const candidates = offer.items.filter((i) => i.product);
        const includedIds = candidates
          .filter((i) => defaultComboImage(i.product!) && (isBundle || !removed.includes(i.product_id)))
          .map((i) => i.product_id);
        const priced = priceCombo(offer, mainRegular, includedIds);

        const lines = candidates.map((item) => {
          const image = defaultComboImage(item.product!);
          const priceLine = priced.addons.find((a) => a.productId === item.product_id);
          const regularPrice = calculateDiscount(item.product!.data);
          return {
            item,
            product: item.product!,
            image,
            available: image !== null,
            included: includedIds.includes(item.product_id),
            regularPrice,
            comboPrice: priceLine?.unitPrice ?? (item.combo_price == null ? regularPrice : Number(item.combo_price)),
          };
        });

        const included = lines.filter((l) => l.included);
        const total = priced.main.unitPrice + priced.addons.reduce((sum, a) => sum + a.unitPrice, 0);
        const regularTotal = mainRegular + included.reduce((sum, l) => sum + l.regularPrice, 0);

        return {
          offer,
          lines,
          isBundle,
          mainPrice: priced.main.unitPrice,
          total,
          regularTotal,
          count: included.length + 1,
          canBuy: isBundle ? lines.every((l) => l.available) : included.length > 0,
        };
      })
      .filter((view) => view.lines.length > 0);
  });

  removeComboItem(offerId: number, productId: string): void {
    this.comboExcluded.update((state) => ({
      ...state,
      [offerId]: [...(state[offerId] ?? []), productId],
    }));
  }

  restoreComboItem(offerId: number, productId: string): void {
    this.comboExcluded.update((state) => ({
      ...state,
      [offerId]: (state[offerId] ?? []).filter((id) => id !== productId),
    }));
  }

  readonly comboImageUrl = (productId: string, image: ProductImage | null): string =>
    image ? getProductImageUrl(productId, image.image_uuid, image.extension) : '';

  buyCombo(offerId: number): void {
    const view = this.comboViews().find((v) => v.offer.id === offerId);
    if (!view?.canBuy) return;
    const main = this.buildMainItem();
    if (!main) return;
    const productIds = view.lines.filter((l) => l.included).map((l) => l.item.product_id);
    const lines = this.buildComboLines(view.offer, productIds, main);
    if (!lines) return;
    this.cartService.addCombo(lines);
    this.passReferralToCheckout();
    this.quantity.set(1);
    this.router.navigate(['/cart']);
  }

  private buildComboLines(offer: ComboOffer, productIds: string[], main: CartItem): CartItem[] | null {
    const priced = priceCombo(offer, this.finalPrice(), productIds);
    if (priced.addons.length === 0) return null;
    const group = newComboGroupId();
    const comboBase = {
      offerId: offer.id,
      group,
      title: offer.title,
      pricingType: offer.pricing_type,
    };

    const addons: CartItem[] = [];
    for (const line of priced.addons) {
      const product = offer.items.find((i) => i.product_id === line.productId)?.product;
      const image = product ? defaultComboImage(product) : null;
      if (!product || !image) return null;
      addons.push({
        product: product.data,
        quantity: main.quantity,
        selectedColor: image.color,
        selectedImageId: image.image_uuid,
        selectedImageExtension: image.extension,
        selectedImageQuantity: image.quantity,
        combo: {
          ...comboBase,
          isMain: false,
          unitPrice: line.unitPrice,
          regularPrice: line.regularPrice,
        },
      });
    }

    return [
      {
        ...main,
        combo: {
          ...comboBase,
          isMain: true,
          unitPrice: priced.main.unitPrice,
          regularPrice: priced.main.regularPrice,
        },
      },
      ...addons,
    ];
  }

  readonly selectedVideoIndex = signal<number | null>(null);

  readonly productVideos = computed(() => {
    const videos = this.product()?.videos ?? [];
    return videos
      .map((v, index) => {
        const embed = this.toEmbedUrl(v.platform, v.url);
        const thumbnail = this.videoThumbnail(v.platform, v.url);
        return embed
          ? {
              index,
              platform: v.platform,
              thumbnail,
              embedUrl: this.sanitizer.bypassSecurityTrustResourceUrl(embed),
            }
          : null;
      })
      .filter((v) => v !== null);
  });

  readonly selectedVideo = computed(() => {
    const idx = this.selectedVideoIndex();
    if (idx === null) return null;
    return this.productVideos().find((v) => v.index === idx) ?? null;
  });

  selectVideo(index: number): void {
    this.selectedVideoIndex.set(index);
  }

  private videoThumbnail(platform: string, url: string): string | null {
    if (platform === 'youtube') {
      const id = this.extractYouTubeId(url);
      return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
    }
    return null;
  }

  private toEmbedUrl(platform: string, url: string): string | null {
    if (platform === 'youtube') {
      const id = this.extractYouTubeId(url);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (platform === 'facebook') {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`;
    }
    return null;
  }

  private extractYouTubeId(url: string): string | null {
    try {
      const u = new URL(url);
      if (u.hostname.includes('youtu.be')) return u.pathname.slice(1) || null;
      if (u.pathname.startsWith('/embed/')) return u.pathname.split('/')[2] || null;
      if (u.pathname.startsWith('/shorts/')) return u.pathname.split('/')[2] || null;
      return u.searchParams.get('v');
    } catch {
      return null;
    }
  }

  readonly hasSpecifications = computed(() => {
    const product = this.product();
    if (!product) return false;
    const specs = product.data.specifications;
    return specs && typeof specs === 'object' && Object.keys(specs).length > 0;
  });

  readonly imageBaseUrl = getProductImageBaseUrl();

  readonly breadcrumbs = computed<BreadcrumbItem[]>(() => {
    const product = this.product();
    const base: BreadcrumbItem[] = [];

    if (!product) return base;

    const productCategoryIds = new Set((product.categories ?? []).map((c) => c.id));
    const tree = this.categoryTree.value() ?? [];

    const findPath = (
      nodes: CategoryTreeNode[],
      path: CategoryTreeNode[],
    ): CategoryTreeNode[] | null => {
      for (const node of nodes) {
        const current = [...path, node];
        if (productCategoryIds.has(node.id)) return current;
        const found = findPath(node.children, current);
        if (found) return found;
      }
      return null;
    };

    const categoryPath = findPath(tree, []);
    if (categoryPath) {
      for (const node of categoryPath) {
        base.push({ label: node.name, route: `/${node.slug}` });
      }
    }

    base.push({ label: product.data.name });

    return base;
  });

  readonly availableColors = computed(() => {
    const product = this.product();
    if (!product) return [];

    const allImages = product.images;
    const uniqueColors = [...new Set(allImages.map((img) => img.color))];
    return uniqueColors;
  });

  readonly colorOptions = computed(() => {
    const images = this.product()?.images ?? [];
    return this.availableColors().map((color) => ({
      color,
      label: getColorLabel(color),
      imageId: images.find((img) => img.color === color)?.image_uuid ?? '',
    }));
  });
  readonly selectedColorOption = computed(() => {
    const options = this.colorOptions();
    return options.find((option) => option.color === this.selectedColor()) ?? options[0] ?? null;
  });
  readonly colorsOpen = signal(false);
  private readonly colorTrigger = viewChild<ElementRef<HTMLButtonElement>>('colorTrigger');

  readonly finalPrice = computed(() => {
    const product = this.product();
    if (!product) return 0;

    const variant = this.priceVariant();
    if (variant) return Number(variant.price);

    return calculateDiscount(product.data);
  });

  private readonly referralProgram = rxResource({
    stream: () => this.referralService.getProgram(),
  });
  readonly referralEnabled = computed(
    () =>
      !this.isPartner() &&
      this.selectedImageQuantity() > 0 &&
      this.referralProgram.hasValue() &&
      this.referralProgram.value().is_enabled,
  );
  readonly referralCode = linkedSignal({
    source: () => this.product_id(),
    computation: () => this.referralCodeService.readFromUrl(),
  });

  readonly referralQuote = rxResource({
    params: (): ReferralQuoteRequest | undefined => {
      const code = this.referralCode();
      const product = this.product();
      const color = this.displayImage()?.color;
      const variant = this.priceVariant();
      if (!code || !product || !color || !this.referralEnabled()) return undefined;
      if (this.isCable() && !variant) return undefined;
      return {
        code,
        items: [
          {
            product_id: product.data.id,
            quantity: 1,
            color,
            ...(variant
              ? { cable_config: { watts: variant.watts, length_cm: variant.length_cm } }
              : {}),
          },
        ],
      };
    },
    stream: ({ params }) => this.referralService.quote(params),
  });
  readonly appliedReferral = computed(() =>
    this.referralQuote.hasValue() ? this.referralQuote.value() : null,
  );
  readonly referralPrice = computed(() => {
    const quote = this.appliedReferral();
    return quote ? this.finalPrice() - Number(quote.discount) : null;
  });
  readonly totalDiscountPercent = computed(() => {
    const product = this.product();
    if (!product) return 0;
    const referralPrice = this.referralPrice();
    if (referralPrice === null) return product.data.discount;
    return (1 - referralPrice / Number(product.data.price)) * 100;
  });
  readonly referralError = computed(() => {
    const error = this.referralQuote.error();
    return error ? errorMessage(error, 'კოდის შემოწმება ვერ მოხერხდა') : '';
  });

  applyReferralCode(value: string): void {
    const code = normalizeReferralCode(value);
    if (code === this.referralCode()) {
      this.referralQuote.reload();
      return;
    }
    this.referralCode.set(code);
  }

  private passReferralToCheckout(): void {
    if (this.referralEnabled() && !this.referralError()) {
      this.referralCodeService.setForCheckout(this.referralCode());
    }
  }

  removeReferralCode(): void {
    this.referralCode.set('');
    this.referralCodeService.clear();
  }

  readonly displayWarranty = computed(() => {
    const variant = this.priceVariant();
    if (variant) return variant.warranty_months === 1 ? '1 თვე' : `${variant.warranty_months} თვე`;
    return this.product()?.data.warranty ?? '';
  });

  setWatts(w: number): void {
    if (this.selectedWatts() === w) return;
    const prevIdx = this.selectedLengthIdx();
    const prevLengths = this.cableLengths();
    this.selectedWatts.set(w);
    if (prevIdx === null) {
      this.selectedLengthIdx.set(null);
      return;
    }
    const prevLength = prevLengths[prevIdx];
    const nextLengths = this.cableVariants()
      .filter((v) => v.watts === w)
      .map((v) => v.length_cm)
      .sort((a, b) => a - b);
    if (nextLengths.length === 0) {
      this.selectedLengthIdx.set(null);
      return;
    }
    const exactIdx = nextLengths.indexOf(prevLength);
    if (exactIdx !== -1) {
      this.selectedLengthIdx.set(exactIdx);
      return;
    }
    let closestIdx = 0;
    let closestDiff = Infinity;
    nextLengths.forEach((len, i) => {
      const diff = Math.abs(len - prevLength);
      if (diff < closestDiff) {
        closestDiff = diff;
        closestIdx = i;
      }
    });
    this.selectedLengthIdx.set(closestIdx);
  }

  setLengthIdx(idx: number | null): void {
    this.selectedLengthIdx.set(idx);
    this.lengthError.set(false);
  }

  onLengthSliderChange(event: Event): void {
    const value = +(event.target as HTMLInputElement).value;
    this.selectedLengthIdx.set(value === 0 ? null : value - 1);
    this.lengthError.set(false);
  }

  readonly colorImages = computed(() => {
    const product = this.product();
    if (!product) return [];

    const allImages = product.images;
    const color = this.selectedColor();

    if (!color) {
      const primaryImage = allImages.find((img) => img.is_primary);
      return primaryImage ? [primaryImage] : allImages.slice(0, 1);
    }

    const imagesMatchingColor = allImages.filter((img) => img.color === color);
    return imagesMatchingColor;
  });

  readonly displayImage = computed(() => {
    const availableImages = this.colorImages();
    const imageId = this.selectedImageId();

    if (imageId) {
      const matchingImage = availableImages.find((img) => img.image_uuid === imageId);
      if (matchingImage) {
        return matchingImage;
      }
    }

    return availableImages[0] || null;
  });

  constructor() {
    // Initialize image selection when product loads
    effect(() => {
      const product = this.product();
      if (!product) return;

      if (product.images.length) {
        this.initializeImageSelection(product.images);
      }
    });

    effect(() => {
      this.product_id();
      this.comboExcluded.set({});
      this.colorsOpen.set(false);
    });

    effect(() => {
      const product = this.product();
      if (!product) return;
      if (!this.hasSpecifications()) {
        this.activeTab.set('description');
      }
    });

    effect(() => {
      const product = this.product();
      if (!product || !isPlatformBrowser(this.platformId)) return;
      const userId = this.authService.user()?.user_id ?? null;
      this.productsService.addProductViews(product.data.id, userId).subscribe();
    });

    // Init variant from URL params (or defaults) once variants load
    effect(() => {
      const watts = this.cableWattsOptions();
      if (watts.length === 0) return;
      if (this.selectedWatts() !== null && watts.includes(this.selectedWatts()!)) return;

      const params = this.queryParams();
      const wParam = Number(params.get('w'));
      const lenParam = Number(params.get('len'));

      const chosenWatts = watts.includes(wParam) ? wParam : watts[0];
      this.selectedWatts.set(chosenWatts);

      const lengths = this.cableVariants()
        .filter((v) => v.watts === chosenWatts)
        .map((v) => v.length_cm)
        .sort((a, b) => a - b);
      const lenIdx = lengths.indexOf(lenParam);
      this.selectedLengthIdx.set(lenIdx !== -1 ? lenIdx : null);
    });

    // Sync variant -> URL (replaceUrl to avoid history pollution)
    effect(() => {
      if (!isPlatformBrowser(this.platformId)) return;
      if (!this.isCable()) return;
      const watts = this.selectedWatts();
      const lengths = this.cableLengths();
      const idx = this.selectedLengthIdx();
      if (watts === null || lengths.length === 0 || idx === null) return;
      const len = lengths[Math.min(idx, lengths.length - 1)];
      const cur = this.queryParams();
      if (Number(cur.get('w')) === watts && Number(cur.get('len')) === len) return;
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { w: watts, len },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    });

    // Re-run SEO when product / variant / breadcrumb tree changes
    effect(() => {
      const product = this.product();
      if (!product) return;
      this.selectedVariant();
      this.categoryTree.value();
      this.updateSEO(product, this.slug());
    });
  }

  private initializeImageSelection(images: ProductImage[]): void {
    const primaryImage = images.find((img) => img.is_primary);

    if (primaryImage) {
      this.selectedImageId.set(primaryImage.image_uuid);
      this.selectedColor.set(primaryImage.color);
    }
  }

  pickColor(color: string): void {
    this.selectColor(color);
    if (!this.colorsOpen()) return;
    this.colorsOpen.set(false);
    this.colorTrigger()?.nativeElement.focus({ preventScroll: true });
  }

  selectColor(color: string): void {
    if (this.selectedColor() === color) return;

    this.imageLoading.set(true);
    this.selectedVideoIndex.set(null);
    this.selectedColor.set(color);
    this.quantity.set(1);

    const colorImages = this.product()?.images.filter((img) => img.color === color);
    if (colorImages && colorImages.length > 0) {
      this.selectedImageId.set(colorImages[0].image_uuid);
    } else {
      this.selectedImageId.set(null);
    }
  }

  selectImage(imageId: string): void {
    this.selectedVideoIndex.set(null);
    if (this.selectedImageId() === imageId) return;
    this.imageLoading.set(true);
    this.selectedImageId.set(imageId);
  }

  onMainImageLoad(): void {
    this.imageLoading.set(false);
  }

  getImageSrc(imageId: string): string {
    const product = this.product();
    if (!product) return '';

    const image = product.images.find((img) => img.image_uuid === imageId);
    if (!image) return '';

    return getProductImageUrl(product.data.id, imageId, image.extension);
  }

  updateProductCount(changeAmount: number): void {
    const maxAvailable = this.selectedImageQuantity();
    const currentQuantity = this.quantity();
    const newQuantity = currentQuantity + changeAmount;

    const clampedQuantity = Math.max(1, Math.min(newQuantity, maxAvailable));

    this.quantity.set(clampedQuantity);
  }

  selectTab(tab: TabName): void {
    this.activeTab.set(tab);
  }

  decodeHtml(text: string): string {
    return text
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
  }

  goToPrevImage(): void {
    const images = this.colorImages();
    const idx = this.currentImageIndex();
    if (idx > 0) {
      this.selectImage(images[idx - 1].image_uuid);
    }
  }

  goToNextImage(): void {
    const images = this.colorImages();
    const idx = this.currentImageIndex();
    if (idx < images.length - 1) {
      this.selectImage(images[idx + 1].image_uuid);
    }
  }

  onTouchStart(event: TouchEvent): void {
    this.touchStartX = event.touches[0].clientX;
    this.touchStartY = event.touches[0].clientY;
    this.isSwiping = false;
  }

  onTouchMove(event: TouchEvent): void {
    const deltaX = event.touches[0].clientX - this.touchStartX;
    const deltaY = event.touches[0].clientY - this.touchStartY;

    // Only start swiping if horizontal movement exceeds vertical
    if (!this.isSwiping && Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      this.isSwiping = true;
    }

    if (this.isSwiping) {
      event.preventDefault();
      this.swipeOffset.set(deltaX);
    }
  }

  onTouchEnd(): void {
    const offset = this.swipeOffset();
    const threshold = 50;

    if (offset < -threshold) {
      this.goToNextImage();
    } else if (offset > threshold) {
      this.goToPrevImage();
    }

    this.swipeOffset.set(0);
    this.isSwiping = false;
  }

  openLightbox(): void {
    this.lightboxOpen.set(true);
  }

  closeLightbox(): void {
    this.lightboxOpen.set(false);
  }

  onLightboxImageChange(imageId: string): void {
    this.selectImage(imageId);
  }

  private buildMainItem(): CartItem | null {
    const productData = this.product();
    const color = this.selectedColor();
    const imageId = this.selectedImageId();

    if (!productData || !color || !imageId) return null;

    if (this.isCable() && !this.hasSelectedLength()) {
      this.lengthError.set(true);
      this.lengthSection()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return null;
    }

    const selectedImage = productData.images.find((img) => img.image_uuid === imageId);
    if (!selectedImage || selectedImage.quantity === 0) return null;

    const cable = this.cableConfig();

    return {
      product: productData.data,
      quantity: this.quantity(),
      selectedColor: color,
      selectedImageId: imageId,
      selectedImageExtension: selectedImage.extension,
      selectedImageQuantity: selectedImage.quantity,
      ...(cable ? { cableConfig: cable } : {}),
    };
  }

  addToCart(): void {
    const mainItem = this.buildMainItem();
    if (!mainItem) return;

    this.cartService.addItem(mainItem);
    this.passReferralToCheckout();

    this.quantity.set(1);
    this.router.navigate(['/cart']);
  }

  private updateSEO(product: ProductResponse, slug: string): void {
    const price = this.finalPrice();
    const image = product.images?.[0];
    if (!image) return;
    const ogImage = product.seo?.og_image_uuid
      ? product.images.find((img) => img.image_uuid === product.seo!.og_image_uuid) ?? image
      : image;
    const imageUrl = getProductImageUrl(product.data.id, ogImage.image_uuid, ogImage.extension);
    const allImageUrls = product.images
      .slice(0, 6)
      .map((img) => getProductImageUrl(product.data.id, img.image_uuid, img.extension));

    const variant = this.selectedVariant();
    const variantSuffix = variant ? ` ${variant.watts}W ${variant.length_cm}სმ` : '';
    const canonicalSlug = product.seo?.slug?.trim() || slug;
    const canonicalUrl = `https://tene.ge/products/${canonicalSlug}/${product.data.id}`;

    if (
      isPlatformBrowser(this.platformId) &&
      product.seo?.slug &&
      product.seo.slug !== slug
    ) {
      this.router.navigate(['/products', product.seo.slug, product.data.id], {
        queryParamsHandling: 'preserve',
        replaceUrl: true,
      });
    }

    const seo = product.seo;
    const adminTitle = seo?.meta_title?.trim();
    const adminDescription = seo?.meta_description?.trim();
    const adminKeywords = seo?.meta_keywords?.filter(Boolean) ?? [];
    const searchTerms = seo?.search_terms?.filter(Boolean) ?? [];

    const categoryKeyword = product.categories?.[0]?.name ?? '';
    const inStock = product.data.quantity > 0;

    const title = adminTitle
      ? `${adminTitle}${variantSuffix}`
      : `${product.data.name}${variantSuffix}, ${price}₾ | Tene`;

    const valueProps = inStock
      ? 'ოფიციალური გარანტია, სწრაფი მიწოდება საქართველოს მასშტაბით.'
      : 'პროდუქტი დროებით არ არის მარაგში.';
    const brandPart = product.data.brand_name ? `${product.data.brand_name} ` : '';
    const categoryPart = categoryKeyword ? `${categoryKeyword}: ` : '';
    const computedDescription =
      adminDescription ??
      `${categoryPart}${brandPart}${product.data.name} ფასი ${price}₾. ${valueProps} შეუკვეთეთ Tene-ზე.`;

    const keywordList = [
      ...adminKeywords,
      ...searchTerms,
      product.data.name,
      `${product.data.name} ფასი`,
      `${product.data.name} ყიდვა`,
      categoryKeyword,
      product.data.brand_name,
      product.data.brand_name ? `${product.data.brand_name} საქართველო` : '',
    ]
      .filter((v) => v && v.toString().trim())
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .slice(0, 15);

    this.seoService.setMetaTags({
      title,
      description: computedDescription,
      image: imageUrl,
      imageAlt: `${product.data.name} - ${ogImage.color}`,
      url: canonicalUrl,
      type: 'product',
      keywords: keywordList.join(', '),
    });

    this.seoService.setRobots(!!seo?.no_index);

    this.schemaService.clearSchemas();

    const schemaDescription = adminDescription || product.data.description || computedDescription;
    const variants = this.cableVariants();
    this.schemaService.addProductSchema({
      name: product.data.name,
      description: schemaDescription,
      image: allImageUrls.length > 0 ? allImageUrls : imageUrl,
      sku: product.data.sku,
      mpn: product.data.sku,
      brand_name: product.data.brand_name,
      price: price,
      currency: 'GEL',
      availability: inStock ? 'InStock' : 'OutOfStock',
      condition: 'NewCondition',
      url: canonicalUrl,
      variants:
        variants.length > 0
          ? variants.map((v) => ({
              sku: `${product.data.sku}-${v.id}`,
              name: `${product.data.name} ${v.watts}W ${v.length_cm}სმ`,
              price: Number(v.price),
              url: `${canonicalUrl}?w=${v.watts}&len=${v.length_cm}`,
            }))
          : undefined,
    });

    const breadcrumbItems = this.breadcrumbs().map((item) => ({
      name: item.label,
      url: item.route ? `https://tene.ge${item.route}` : canonicalUrl,
    }));

    this.schemaService.addBreadcrumbSchema(breadcrumbItems);

    const faqs = seo?.faqs?.filter((f) => f.question?.trim() && f.answer?.trim()) ?? [];
    if (faqs.length > 0) {
      this.schemaService.addFaqSchema(faqs);
    }
  }

  readonly seoFaqs = computed(() => {
    const faqs = this.product()?.seo?.faqs ?? [];
    return faqs.filter((f) => f.question?.trim() && f.answer?.trim());
  });

  readonly seoSearchTerms = computed(() => {
    return this.product()?.seo?.search_terms?.filter((t) => t?.trim()) ?? [];
  });

  readonly seoKeywords = computed(() => {
    return this.product()?.seo?.meta_keywords?.filter((k) => k?.trim()) ?? [];
  });

  readonly questionText = signal('');
  readonly chatChannel = signal<'messenger' | 'whatsapp' | null>(null);
  readonly chatSent = signal(false);

  selectChatChannel(channel: 'messenger' | 'whatsapp'): void {
    this.chatChannel.set(channel);
    this.chatSent.set(false);
  }

  resetChatChannel(): void {
    this.chatChannel.set(null);
    this.chatSent.set(false);
    this.questionText.set('');
  }

  onChatSend(): void {
    if (!this.questionText().trim()) return;
    this.chatSent.set(true);
  }

  private readonly productShareUrl = computed(() => {
    const product = this.product();
    if (!product) return '';
    const slug = encodeURIComponent(product.seo?.slug?.trim() || this.slug());
    const variant = this.selectedVariant();
    const query = variant ? `?w=${variant.watts}&len=${variant.length_cm}` : '';
    return `https://tene.ge/products/${slug}/${product.data.id}${query}`;
  });

  readonly chatUrl = computed(() => {
    const message = encodeURIComponent(
      `${this.questionText().trim()}\n\n${this.productShareUrl()}`.trim(),
    );
    return this.chatChannel() === 'whatsapp'
      ? `https://wa.me/995598210210?text=${message}`
      : `https://m.me/TeneUSB?text=${message}`;
  });

  readonly relatedScrollState = signal(false);

  scrollRelatedLeft(el: HTMLElement) {
    el.scrollBy({ left: -300, behavior: 'smooth' });
  }

  scrollRelatedRight(el: HTMLElement) {
    el.scrollBy({ left: 300, behavior: 'smooth' });
  }

  onRelatedScroll(el: HTMLElement) {
    this.relatedScrollState.set(el.scrollLeft > 0);
  }
}
