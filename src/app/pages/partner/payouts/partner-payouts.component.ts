import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { PartnerPayout } from '@core/interfaces/partner.interface';
import { PartnerService } from '@core/services/partner/partner.service';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { formatDateTime } from '@utils/companies';
import { formatTetri } from '@utils/partners';

@Component({
  selector: 'app-partner-payouts',
  imports: [HlmButtonImports, HlmSkeletonImports, HlmTableImports],
  templateUrl: './partner-payouts.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerPayoutsComponent {
  private readonly partnerService = inject(PartnerService);

  readonly formatTetri = formatTetri;
  readonly formatDateTime = formatDateTime;
  readonly profile = this.partnerService.profile;

  readonly payoutsResource = rxResource({
    stream: () => this.partnerService.listPayouts(),
  });

  readonly payouts = computed<PartnerPayout[]>(() =>
    this.payoutsResource.hasValue() ? this.payoutsResource.value() : [],
  );
}
