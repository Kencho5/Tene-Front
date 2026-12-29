import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { SeoService } from '@core/services/seo/seo.service';
import { SchemaService } from '@core/services/seo/schema.service';
import { SharedModule } from '@shared/shared.module';
import {
  BreadcrumbComponent,
  BreadcrumbItem,
} from '@shared/components/ui/breadcrumb/breadcrumb.component';
import {
  CASH_ON_DELIVERY_FEE,
  CHECKOUT_STRINGS,
  DELIVERY_DURATIONS,
  DELIVERY_PRICES,
  SAME_DAY_CUTOFF,
  TBILISI_REGIONS,
  formatGel,
  tbilisiExpressPrice,
} from '@pages/checkout/checkout.config';
import { SITE_ORIGIN, STORE_INFO } from '@utils/store-info';

function districtsWithPrice(price: number): string {
  return TBILISI_REGIONS.filter((region) => tbilisiExpressPrice(String(region.value)) === price)
    .map((region) => region.label)
    .join(', ');
}

@Component({
  selector: 'app-delivery',
  imports: [SharedModule, BreadcrumbComponent],
  templateUrl: './delivery.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryComponent implements OnInit {
  private readonly seoService = inject(SeoService);
  private readonly schemaService = inject(SchemaService);

  readonly store = STORE_INFO;
  readonly fridayNotice = CHECKOUT_STRINGS.fridayNotice;
  readonly expressCutoff = `${SAME_DAY_CUTOFF.hour}:${SAME_DAY_CUTOFF.minute}`;
  readonly codThreshold = formatGel(CASH_ON_DELIVERY_FEE.threshold);
  readonly codFlatFee = formatGel(CASH_ON_DELIVERY_FEE.flat);
  readonly codRate = `${CASH_ON_DELIVERY_FEE.rate * 100}%`;

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'მთავარი', route: '/' },
    { label: 'მიწოდების პირობები' },
  ];

  readonly tariffs = [
    {
      title: 'თბილისი',
      detail: 'სტანდარტული მიწოდება ყველა უბანში',
      duration: DELIVERY_DURATIONS.tbilisi,
      price: formatGel(DELIVERY_PRICES.nextDay),
    },
    {
      title: 'თბილისი, ექსპრესი ცენტრალურ უბნებში',
      detail: districtsWithPrice(DELIVERY_PRICES.expressCentral),
      duration: '1 საათი',
      price: formatGel(DELIVERY_PRICES.expressCentral),
    },
    {
      title: 'თბილისი, ექსპრესი გარეუბანში',
      detail: districtsWithPrice(DELIVERY_PRICES.expressOuter),
      duration: '1 საათი',
      price: formatGel(DELIVERY_PRICES.expressOuter),
    },
    {
      title: 'რეგიონები',
      detail: 'თბილისის გარეთ, მაღალმთიანი რეგიონების გარდა',
      duration: DELIVERY_DURATIONS.outsideTbilisi,
      price: formatGel(DELIVERY_PRICES.outsideTbilisi),
    },
    {
      title: 'მაღალმთიანი რეგიონები',
      detail: 'სვანეთი, რაჭა, ხევსურეთი, თუშეთი, ზემო აჭარა',
      duration: DELIVERY_DURATIONS.highMountain,
      price: formatGel(DELIVERY_PRICES.highMountain),
    },
  ];

  ngOnInit(): void {
    const url = `${SITE_ORIGIN}/delivery`;

    this.seoService.setMetaTags({
      title: 'მიწოდების პირობები: ფასები და ვადები | Tene',
      description: `ტენეს მიწოდება თბილისში ${formatGel(DELIVERY_PRICES.nextDay)}, 1 საათში ${formatGel(DELIVERY_PRICES.expressCentral)}-დან, რეგიონებში ${formatGel(DELIVERY_PRICES.outsideTbilisi)}. მაღაზიიდან გატანა უფასოა.`,
      url,
    });

    this.schemaService.clearSchemas();
    this.schemaService.addBreadcrumbSchema(
      this.breadcrumbs.map((item) => ({
        name: item.label,
        url: item.route ? `${SITE_ORIGIN}${item.route}` : url,
      })),
    );
  }
}
