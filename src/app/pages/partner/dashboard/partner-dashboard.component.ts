import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Order } from '@core/interfaces/products.interface';
import { PartnerService } from '@core/services/partner/partner.service';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { formatDate } from '@utils/companies';
import {
  COMMISSION_STATE_LABELS,
  commissionState,
  formatTetri,
  orderCustomerName,
  orderStatusDot,
  orderStatusLabel,
} from '@utils/partners';

@Component({
  selector: 'app-partner-dashboard',
  imports: [RouterLink, DecimalPipe, HlmButtonImports, HlmSkeletonImports, HlmTableImports],
  templateUrl: './partner-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerDashboardComponent {
  private readonly partnerService = inject(PartnerService);

  readonly formatTetri = formatTetri;
  readonly formatDate = formatDate;
  readonly statusLabel = orderStatusLabel;
  readonly statusDot = orderStatusDot;
  readonly customerName = orderCustomerName;
  readonly commissionLabel = (order: Order) => COMMISSION_STATE_LABELS[commissionState(order.status)];

  readonly profileResource = this.partnerService.profileResource;
  readonly profile = this.partnerService.profile;
  readonly discount = computed(() => Number(this.profile()?.discount_percent ?? 0));

  readonly recentOrders = rxResource({
    stream: () => this.partnerService.listOrders({ limit: 5 }),
  });

  readonly orders = computed<Order[]>(() =>
    this.recentOrders.hasValue() ? this.recentOrders.value().orders : [],
  );
}
