import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AltaProduct, AltaStatus, AltaSyncRun } from '@core/interfaces/admin/alta.interface';
import { AltaService } from '@core/services/admin/alta.service';
import { ToastService } from '@core/services/toast.service';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { AltaPricingDialogComponent } from '@shared/components/admin/alta-pricing-dialog/alta-pricing-dialog.component';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { BADGE_AMBER, BADGE_GRAY, BADGE_GREEN, BADGE_RED, errorMessage, formatDateTime, formatMoney } from '@utils/companies';
import { getProductImageUrl } from '@utils/product-image-url';

type AltaTab = 'draft' | 'published' | 'below_cost' | 'delisted' | 'all';
type AltaState = 'draft' | 'hidden' | 'published' | 'delisted';

const POLL_MS = 3000;

const STATE_LABELS: Record<AltaState, string> = {
  draft: 'დრაფტი',
  hidden: 'დამალული',
  published: 'გამოქვეყნებული',
  delisted: 'Alta-მ მოხსნა',
};

const STATE_BADGES: Record<AltaState, string> = {
  draft: BADGE_AMBER,
  hidden: BADGE_GRAY,
  published: BADGE_GREEN,
  delisted: BADGE_RED,
};

const RUN_LABELS: Record<AltaSyncRun['status'], string> = {
  running: 'მიმდინარეობს',
  success: 'წარმატებული',
  failed: 'წარუმატებელი',
};

const RUN_BADGES: Record<AltaSyncRun['status'], string> = {
  running: BADGE_AMBER,
  success: BADGE_GREEN,
  failed: BADGE_RED,
};

function productState(product: AltaProduct): AltaState {
  if (!product.is_listed) return 'delisted';
  if (product.enabled) return 'published';
  return product.pricing_mode ? 'hidden' : 'draft';
}

function isBelowCost(product: AltaProduct): boolean {
  return product.is_listed && Number(product.price) < Number(product.alta_price);
}

function inTab(product: AltaProduct, tab: AltaTab): boolean {
  const state = productState(product);
  switch (tab) {
    case 'draft':
      return state === 'draft' || state === 'hidden';
    case 'below_cost':
      return isBelowCost(product);
    case 'all':
      return true;
    default:
      return state === tab;
  }
}

@Component({
  selector: 'app-admin-alta',
  imports: [
    RouterLink,
    DecimalPipe,
    AdminDialogComponent,
    AltaPricingDialogComponent,
    HlmButtonImports,
    HlmInputImports,
    HlmLabelImports,
    HlmSelectImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmSwitchImports,
    HlmTableImports,
  ],
  templateUrl: './admin-alta.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAltaComponent {
  private readonly altaService = inject(AltaService);
  private readonly toastService = inject(ToastService);

  readonly formatMoney = formatMoney;
  readonly formatDateTime = formatDateTime;
  readonly toNumber = Number;
  readonly productState = productState;
  readonly isBelowCost = isBelowCost;
  readonly stateLabels = STATE_LABELS;
  readonly stateBadges = STATE_BADGES;
  readonly runLabels = RUN_LABELS;
  readonly runBadges = RUN_BADGES;

  readonly statusResource = rxResource({ stream: () => this.altaService.getStatus() });
  readonly status = linkedSignal<AltaStatus | null, AltaStatus | null>({
    source: () => (this.statusResource.hasValue() ? this.statusResource.value() : null),
    computation: (current, previous) => current ?? previous?.value ?? null,
  });
  readonly lastRun = computed(() => this.status()?.runs[0] ?? null);
  readonly isRunning = computed(() => this.status()?.is_running ?? false);
  readonly isStarting = signal(false);
  readonly historyOpen = signal(false);

  readonly productsResource = rxResource({ stream: () => this.altaService.listProducts() });
  readonly products = computed<AltaProduct[]>(() =>
    this.productsResource.hasValue() ? this.productsResource.value() : [],
  );
  readonly tab = signal<AltaTab>('draft');
  readonly search = signal('');
  readonly tabs = computed(() =>
    (
      [
        ['draft', 'დრაფტები'],
        ['published', 'გამოქვეყნებული'],
        ['below_cost', 'Alta-ს ფასზე დაბალი'],
        ['delisted', 'მოხსნილი'],
        ['all', 'ყველა'],
      ] as [AltaTab, string][]
    ).map(([value, label]) => ({
      value,
      label,
      count: this.products().filter((product) => inTab(product, value)).length,
    })),
  );
  readonly visibleProducts = computed(() => {
    const terms = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    return this.products().filter((product) => {
      const text = `${product.name} ${product.sku} ${product.mpn ?? ''} ${product.brand_name ?? ''}`.toLowerCase();
      return inTab(product, this.tab()) && terms.every((term) => text.includes(term));
    });
  });
  readonly pricingTarget = signal<AltaProduct | null>(null);

  readonly hours = Array.from({ length: 24 }, (_, hour) => String(hour));
  readonly intervals = Array.from({ length: 24 }, (_, index) => String(index + 1));
  readonly hourToString = (value: string) => `${value.padStart(2, '0')}:00`;
  readonly intervalToString = (value: string) => `${value} საათი`;
  readonly settingsOpen = signal(false);
  readonly isSavingSettings = signal(false);
  readonly enabledDraft = signal(true);
  readonly startDraft = signal('7');
  readonly endDraft = signal('20');
  readonly intervalDraft = signal('2');
  readonly rangeInvalid = computed(() => Number(this.startDraft()) > Number(this.endDraft()));
  readonly slotsPreview = computed(() => {
    const slots: string[] = [];
    for (let hour = Number(this.startDraft()); hour <= Number(this.endDraft()); hour += Number(this.intervalDraft())) {
      slots.push(this.hourToString(String(hour)));
    }
    return slots.join(', ');
  });

  constructor() {
    let wasRunning = false;
    effect((onCleanup) => {
      const running = this.isRunning();
      const isLoading = this.statusResource.isLoading();
      if (wasRunning && !running) this.productsResource.reload();
      wasRunning = running;
      if (!running || isLoading) return;
      const timer = setTimeout(() => this.statusResource.reload(), POLL_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  startSync(): void {
    if (this.isStarting() || this.isRunning()) return;
    this.isStarting.set(true);
    this.altaService.startSync().subscribe({
      next: () => {
        this.isStarting.set(false);
        this.status.update((status) => (status ? { ...status, is_running: true } : status));
        this.statusResource.reload();
      },
      error: (error) => {
        this.isStarting.set(false);
        this.statusResource.reload();
        this.toastService.add('შეცდომა', errorMessage(error, 'სინქრონიზაცია ვერ დაიწყო'), 5000, 'error');
      },
    });
  }

  openSettings(): void {
    const settings = this.status()?.settings;
    if (!settings) return;
    this.enabledDraft.set(settings.is_enabled);
    this.startDraft.set(String(settings.start_hour));
    this.endDraft.set(String(settings.end_hour));
    this.intervalDraft.set(String(settings.interval_hours));
    this.settingsOpen.set(true);
  }

  saveSettings(): void {
    if (this.isSavingSettings() || this.rangeInvalid()) return;
    this.isSavingSettings.set(true);
    this.altaService
      .updateSettings({
        is_enabled: this.enabledDraft(),
        start_hour: Number(this.startDraft()),
        end_hour: Number(this.endDraft()),
        interval_hours: Number(this.intervalDraft()),
      })
      .subscribe({
        next: (status) => {
          this.isSavingSettings.set(false);
          this.settingsOpen.set(false);
          this.statusResource.set(status);
          this.toastService.add('წარმატება', 'განრიგი შენახულია', 3000, 'success');
        },
        error: (error) => {
          this.isSavingSettings.set(false);
          this.toastService.add('შეცდომა', errorMessage(error, 'შენახვა ვერ მოხერხდა'), 5000, 'error');
        },
      });
  }

  onPricingSaved(updated: AltaProduct): void {
    this.pricingTarget.set(null);
    this.productsResource.update((products) =>
      products?.map((product) => (product.product_id === updated.product_id ? updated : product)),
    );
  }

  imageUrl(product: AltaProduct): string | null {
    return product.image_uuid && product.image_extension
      ? getProductImageUrl(product.product_id, product.image_uuid, product.image_extension)
      : null;
  }
}
