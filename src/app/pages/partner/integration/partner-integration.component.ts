import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';
import { ToastService } from '@core/services/toast.service';
import { TBILISI_REGIONS } from '@pages/checkout/checkout.config';
import { georgianCities } from '@shared/components/address-form-modal/georgian-cities';
import { PartnerApiKeysComponent } from '@shared/components/partner-api-keys/partner-api-keys.component';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { ORDER_STATUS_LABELS, partnerApiBaseUrl } from '@utils/partners';

interface ApiEndpoint {
  method: 'GET' | 'POST';
  path: string;
  description: string;
}

const EXAMPLE_ORDER = {
  external_order_id: 'WOO-1001',
  customer_type: 'individual',
  name: 'ნინო',
  surname: 'ბერიძე',
  phone_number: '599123456',
  email: 'client@example.com',
  city: 'tbilisi',
  region: 'vake-saburtalo',
  address: 'რუსთაველის გამზ. 1',
  details: 'ბინა 5',
  delivery_type: 'delivery',
  delivery_time: 'standard',
  comment: null,
  items: [{ product_id: 'SKU-123', color: 'black', quantity: 1, sale_price: '45.00' }],
};

const EXAMPLE_COMPANY = {
  customer_type: 'company',
  organization_type: 'შპს',
  organization_name: 'კომპანია',
  organization_code: '123456789',
};

@Component({
  selector: 'app-partner-integration',
  imports: [PartnerApiKeysComponent, HlmButtonImports, HlmTableImports],
  templateUrl: './partner-integration.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerIntegrationComponent {
  private readonly toastService = inject(ToastService);

  readonly baseUrl = partnerApiBaseUrl(inject(DOCUMENT).location?.origin ?? '');

  readonly endpoints: ApiEndpoint[] = [
    { method: 'GET', path: '/products?limit=100&offset=0&in_stock=true', description: 'პროდუქტები გვერდებად (მაქს. 500)' },
    { method: 'GET', path: '/products/{id ან SKU}', description: 'ერთი პროდუქტი' },
    { method: 'GET', path: '/feed.json', description: 'სრული კატალოგი JSON ფორმატში' },
    { method: 'GET', path: '/feed.xml', description: 'სრული კატალოგი XML ფორმატში' },
    { method: 'POST', path: '/quote', description: 'შეკვეთის ფასის და საკომისიოს გამოთვლა' },
    { method: 'POST', path: '/orders', description: 'შეკვეთის გაგზავნა' },
    { method: 'GET', path: '/orders?status=&search=&limit=&offset=', description: 'შეკვეთების სია' },
    { method: 'GET', path: '/orders/{order_id ან external_order_id}', description: 'შეკვეთის სტატუსი' },
  ];

  readonly statuses = Object.entries(ORDER_STATUS_LABELS);
  readonly cities = georgianCities;
  readonly regions = TBILISI_REGIONS;

  readonly exampleOrder = JSON.stringify(EXAMPLE_ORDER, null, 2);
  readonly exampleCompany = JSON.stringify(EXAMPLE_COMPANY, null, 2);
  readonly exampleCurl = [
    `curl -X POST '${this.baseUrl}/orders' \\`,
    `  -H 'X-API-Key: tp_...' \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  -d @order.json`,
  ].join('\n');
  readonly exampleFeed = `${this.baseUrl}/feed.json?api_key=tp_...`;

  async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toastService.add('დაკოპირდა', '', 2000, 'success');
    } catch {
      this.toastService.add('შეცდომა', 'კოპირება ვერ მოხერხდა', 3000, 'error');
    }
  }
}
