import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { InfoDialogComponent } from '@shared/components/ui/info-dialog/info-dialog.component';
import { DELIVERY_DURATIONS, DELIVERY_PRICES, formatGel } from '@pages/checkout/checkout.config';

@Component({
  selector: 'app-product-policies',
  imports: [InfoDialogComponent],
  templateUrl: './product-policies.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductPoliciesComponent {
  readonly warranty = input<string>('');

  readonly startingPrice = formatGel(Math.min(...Object.values(DELIVERY_PRICES)));

  readonly standardOptions = [
    {
      title: 'თბილისი',
      duration: DELIVERY_DURATIONS.tbilisi,
      price: formatGel(DELIVERY_PRICES.nextDay),
    },
    {
      title: 'რეგიონები',
      duration: DELIVERY_DURATIONS.outsideTbilisi,
      price: formatGel(DELIVERY_PRICES.outsideTbilisi),
    },
    {
      title: 'მაღალმთიანი რეგიონები',
      duration: DELIVERY_DURATIONS.highMountain,
      price: formatGel(DELIVERY_PRICES.highMountain),
    },
  ];

  readonly expressOptions = [
    { title: 'ცენტრალური უბნები', price: formatGel(DELIVERY_PRICES.expressCentral) },
    { title: 'გარეუბანი', price: formatGel(DELIVERY_PRICES.expressOuter) },
  ];
}
