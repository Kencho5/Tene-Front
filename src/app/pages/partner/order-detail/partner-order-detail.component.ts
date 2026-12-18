import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { OrderItem } from '@core/interfaces/products.interface';
import { PartnerService } from '@core/services/partner/partner.service';
import { georgianCities } from '@shared/components/address-form-modal/georgian-cities';
import { TBILISI_REGIONS } from '@pages/checkout/checkout.config';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { formatDateTime, formatMoney } from '@utils/companies';
import {
  COMMISSION_STATE_LABELS,
  commissionState,
  formatTetri,
  orderCustomerName,
  orderStatusDot,
  orderStatusLabel,
} from '@utils/partners';
import { getProductImageUrl } from '@utils/product-image-url';

@Component({
  selector: 'app-partner-order-detail',
  imports: [RouterLink, HlmButtonImports, HlmSkeletonImports],
  templateUrl: './partner-order-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerOrderDetailComponent {
  private readonly partnerService = inject(PartnerService);

  readonly orderId = input.required<string>();

  readonly formatTetri = formatTetri;
  readonly formatMoney = formatMoney;
  readonly formatDateTime = formatDateTime;
  readonly statusLabel = orderStatusLabel;
  readonly statusDot = orderStatusDot;
  readonly customerName = orderCustomerName;

  readonly orderResource = rxResource({
    params: () => this.orderId(),
    stream: ({ params }) => this.partnerService.getOrder(params),
  });

  readonly order = computed(() => (this.orderResource.hasValue() ? this.orderResource.value() : null));
  readonly commissionLabel = computed(() => {
    const order = this.order();
    return order ? COMMISSION_STATE_LABELS[commissionState(order.status)] : '';
  });

  cityLabel(city: string | null): string {
    if (!city) return '—';
    return georgianCities.find((c) => c.value === city)?.label ?? city;
  }

  regionLabel(region: string | null): string {
    if (!region) return '';
    return TBILISI_REGIONS.find((r) => r.value === region)?.label ?? region;
  }

  imageUrl(item: OrderItem): string | null {
    return item.product_image
      ? getProductImageUrl(item.product_id, item.product_image.image_uuid, item.product_image.extension)
      : null;
  }

  lineCommission(item: OrderItem): number | null {
    if (item.partner_price === null || item.partner_price === undefined) return null;
    return (Number(item.price_at_purchase) - Number(item.partner_price)) * item.quantity;
  }
}
