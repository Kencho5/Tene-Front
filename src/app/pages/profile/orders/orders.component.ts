import {
  Component,
  ChangeDetectionStrategy,
  computed,
  inject,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Order, OrderItem } from '@core/interfaces/products.interface';
import { OrderService } from '@core/services/order.service';
import { getProductImageUrl } from '@utils/product-image-url';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'app-orders',
  imports: [SharedModule],
  templateUrl: './orders.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'w-full' },
})
export class OrdersComponent {
  private readonly orderService = inject(OrderService);

  readonly orders = rxResource({
    defaultValue: [] as Order[],
    stream: () => this.orderService.getOrders(),
  });

  readonly totalOrders = computed(() => this.orders.value().length);

  formatAmount(amount: number): string {
    return (amount / 100).toFixed(2);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleString('ka-GE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  statusLabel(status: Order['status']): string {
    switch (status) {
      case 'approved':
        return 'დადასტურებული';
      case 'pending':
        return 'მოლოდინში';
      case 'processing':
        return 'მუშავდება';
      case 'declined':
        return 'უარყოფილი';
      case 'expired':
        return 'ვადაგასული';
      case 'prepared':
        return 'მომზადებულია';
      case 'holiday_delay':
        return 'საახალწლო დასვენება';
      case 'shipped':
      case 'shipped_location':
      case 'shipped_location_same_day':
      case 'shipped_location_next_day':
      case 'shipped_location_rustavi_ponichala':
      case 'shipped_onway':
      case 'shipped_same_day':
      case 'shipped_one_hour':
        return 'გაგზავნილია';
      case 'delivered':
        return 'ჩაბარებულია';
      case 'sold_on_site':
        return 'ადგილიდან გაყიდვა';
      case 'finance_cleared':
        return 'დადასტურებული';
      case 'refunded':
        return 'თანხა დაბრუნებულია';
      case 'partially_refunded':
        return 'თანხა დაბრუნებულია ნაწილობრივ';
      case 'taken_out':
        return 'გატანა';
    }
  }

  statusClass(status: Order['status']): string {
    switch (status) {
      case 'approved':
        return 'bg-green-10 text-green-70';
      case 'declined':
      case 'expired':
        return 'bg-valencia-10 text-valencia-60';
      default:
        return 'bg-platinum-10 text-platinum-60';
    }
  }

  statusDotClass(status: Order['status']): string {
    switch (status) {
      case 'approved':
        return 'bg-green-60';
      case 'declined':
      case 'expired':
        return 'bg-valencia-50';
      default:
        return 'bg-platinum-40';
    }
  }

  getItemImageUrl(item: OrderItem): string | null {
    if (!item.product_image) return null;
    return getProductImageUrl(
      item.product_id,
      item.product_image.image_uuid,
      item.product_image.extension,
    );
  }
}
