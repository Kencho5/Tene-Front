import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { AltaPricingMode, AltaProduct } from '@core/interfaces/admin/alta.interface';
import { AltaService } from '@core/services/admin/alta.service';
import { ToastService } from '@core/services/toast.service';
import { AdminDialogComponent } from '@shared/components/admin/admin-dialog/admin-dialog.component';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { errorMessage, formatMoney } from '@utils/companies';

const MAX_PRICE = 99999;
const MAX_MARGIN = 1000;

@Component({
  selector: 'app-alta-pricing-dialog',
  imports: [
    DecimalPipe,
    AdminDialogComponent,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSwitchImports,
    HlmToggleGroupImports,
  ],
  templateUrl: './alta-pricing-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AltaPricingDialogComponent {
  private readonly altaService = inject(AltaService);
  private readonly toastService = inject(ToastService);

  readonly product = input.required<AltaProduct | null>();
  readonly closed = output<void>();
  readonly saved = output<AltaProduct>();

  readonly formatMoney = formatMoney;
  readonly mode = linkedSignal<AltaPricingMode>(() => this.product()?.pricing_mode ?? 'margin');
  readonly value = linkedSignal(() => {
    const value = this.product()?.pricing_value;
    return value == null ? '' : String(Number(value));
  });
  readonly publish = linkedSignal(() => {
    const product = this.product();
    return !!product && product.is_listed && (product.enabled || !product.pricing_mode);
  });
  readonly submitted = linkedSignal({ source: this.product, computation: () => false });
  readonly isSaving = signal(false);

  private readonly altaPrice = computed(() => Number(this.product()?.alta_price ?? 0));
  private readonly parsedValue = computed(() => {
    const raw = this.value().replace(',', '.').trim();
    return raw === '' ? NaN : Number(raw);
  });
  readonly valueError = computed(() => {
    const value = this.parsedValue();
    if (this.mode() === 'fixed') {
      return value >= 0.01 && value <= MAX_PRICE ? null : 'მიუთითეთ სწორი ფასი';
    }
    return value >= 0 && value <= MAX_MARGIN ? null : `მიუთითეთ 0-დან ${MAX_MARGIN}-მდე`;
  });
  readonly sellingPrice = computed(() => {
    if (this.valueError()) return null;
    const value = this.parsedValue();
    const price = this.mode() === 'fixed' ? value : this.altaPrice() * (1 + value / 100);
    return Math.round(price * 100) / 100;
  });
  readonly profit = computed(() => {
    const price = this.sellingPrice();
    return price === null ? null : price - this.altaPrice();
  });
  readonly profitPercent = computed(() => {
    const profit = this.profit();
    return profit === null || !this.altaPrice() ? null : (profit / this.altaPrice()) * 100;
  });

  setMode(value: unknown): void {
    if ((value !== 'fixed' && value !== 'margin') || value === this.mode()) return;
    const price = this.sellingPrice();
    const percent = this.profitPercent();
    this.mode.set(value);
    if (price === null || percent === null) {
      this.value.set('');
    } else {
      this.value.set(String(value === 'fixed' ? price : Math.max(0, Math.round(percent * 100) / 100)));
    }
  }

  close(): void {
    if (!this.isSaving()) this.closed.emit();
  }

  submit(): void {
    const product = this.product();
    this.submitted.set(true);
    if (!product || this.isSaving() || this.valueError()) return;

    this.isSaving.set(true);
    this.altaService
      .updatePricing(product.product_id, {
        pricing_mode: this.mode(),
        pricing_value: this.parsedValue(),
        enabled: this.publish(),
      })
      .subscribe({
        next: (updated) => {
          this.isSaving.set(false);
          this.toastService.add(
            'წარმატება',
            updated.enabled ? 'პროდუქტი გამოქვეყნებულია' : 'ფასი შენახულია',
            3000,
            'success',
          );
          this.saved.emit(updated);
        },
        error: (error) => {
          this.isSaving.set(false);
          this.toastService.add('შეცდომა', errorMessage(error, 'შენახვა ვერ მოხერხდა'), 5000, 'error');
        },
      });
  }
}
