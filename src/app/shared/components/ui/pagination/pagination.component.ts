import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { DropdownComponent } from '../dropdown/dropdown.component';

@Component({
  selector: 'app-pagination',
  imports: [NgTemplateOutlet, DropdownComponent],
  templateUrl: './pagination.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  currentPage = input.required<number>();
  totalPages = input.required<number>();
  totalItems = input.required<number>();
  showingFrom = input.required<number>();
  showingTo = input.required<number>();
  limit = input.required<number>();

  pageChange = output<number>();
  limitChange = output<string>();

  readonly limitOptions: ComboboxItems[] = [
    { label: '12', value: '12' },
    { label: '20', value: '20' },
    { label: '30', value: '30' },
    { label: '45', value: '45' },
    { label: '60', value: '60' },
  ];

  readonly navClass =
    'text-platinum-70 hover:text-platinum-100 focus-visible:ring-green-60/30 inline-flex size-10 shrink-0 items-center justify-center rounded-lg outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-40';

  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    if (current <= 4) {
      return [1, 2, 3, 4, 5, -1, total];
    }

    if (current >= total - 3) {
      return [1, -1, total - 4, total - 3, total - 2, total - 1, total];
    }

    return [1, -1, current - 1, current, current + 1, -1, total];
  });

  readonly mobilePageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();

    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    if (current <= 2) {
      return [1, 2, 3, -1, total];
    }

    if (current >= total - 1) {
      return [1, -1, total - 2, total - 1, total];
    }

    return [1, -1, current, -1, total];
  });

  goToPage(page: number): void {
    this.pageChange.emit(page);
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.pageChange.emit(this.currentPage() + 1);
    }
  }

  previousPage(): void {
    if (this.currentPage() > 1) {
      this.pageChange.emit(this.currentPage() - 1);
    }
  }

  onLimitChange(value: string | undefined): void {
    this.limitChange.emit(value || '15');
  }
}
