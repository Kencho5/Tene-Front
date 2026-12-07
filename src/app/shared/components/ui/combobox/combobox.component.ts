import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  input,
  output,
  model,
  inject,
  ElementRef,
  HostListener,
  DestroyRef,
} from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { FormsModule } from '@angular/forms';
import { ComboboxItems } from '@core/interfaces/combobox.interface';
import { OutsideClickDirective } from '@core/directives/outside-click.directive';

@Component({
  selector: 'app-combobox',
  imports: [SharedModule, FormsModule, OutsideClickDirective],
  templateUrl: './combobox.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComboboxComponent {
  readonly selectedValue = model<string | undefined>();
  readonly placeholder = input<string>('');
  readonly searchPlaceholder = input.required<string>();
  readonly notFoundText = input.required<string>();
  readonly error = input<boolean>(false);
  readonly customClass = input<string>('');
  readonly items = input.required<ComboboxItems[]>();
  readonly disabled = input<boolean>(false);

  readonly selectedValueChange = output<string>();

  readonly fixedPanel = input<boolean>(false);

  private readonly host = inject(ElementRef<HTMLElement>);

  readonly opened = signal<boolean>(false);
  readonly searchValue = signal<string>('');
  readonly panelTop = signal<number | null>(null);
  readonly panelBottom = signal<number | null>(null);
  readonly panelLeft = signal<number>(0);
  readonly panelWidth = signal<number>(0);

  toggle(): void {
    const next = !this.opened();
    if (next && this.fixedPanel()) this.updatePanelPosition();
    this.opened.set(next);
  }

  constructor() {
    const onScroll = (event: Event) => {
      if (!this.opened() || !this.fixedPanel()) return;
      if (this.host.nativeElement.contains(event.target as Node)) return;
      this.updatePanelPosition();
    };
    document.addEventListener('scroll', onScroll, true);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('scroll', onScroll, true));
  }

  @HostListener('window:resize')
  onResize(): void {
    if (this.opened() && this.fixedPanel()) this.updatePanelPosition();
  }

  private updatePanelPosition(): void {
    const trigger = this.host.nativeElement.querySelector('button');
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const panelHeight = 320;
    const openUp =
      window.innerHeight - rect.bottom < panelHeight && rect.top > window.innerHeight - rect.bottom;
    this.panelTop.set(openUp ? null : rect.bottom + 4);
    this.panelBottom.set(openUp ? window.innerHeight - rect.top + 4 : null);
    this.panelLeft.set(rect.left);
    this.panelWidth.set(Math.max(rect.width, 200));
  }

  getIndentLevel(value: string): number {
    const parts = value.split(':');
    if (parts.length === 2 && !isNaN(Number(parts[0]))) {
      return Number(parts[0]);
    }
    return 0;
  }

  getActualValue(value: string): string {
    const parts = value.split(':');
    if (parts.length === 2) {
      return parts[1];
    }
    return value;
  }

  readonly filteredItems = computed(() => {
    const filtered = this.items().filter((item) =>
      item.label.toLowerCase().includes(this.searchValue().toLowerCase()),
    );
    const idx = filtered.findIndex(
      (item) => item.label === 'კაბელები' && this.getIndentLevel(item.value) === 0,
    );
    if (idx === -1) return filtered;
    const block: typeof filtered = [filtered[idx]];
    for (let i = idx + 1; i < filtered.length; i++) {
      if (this.getIndentLevel(filtered[i].value) === 0) break;
      block.push(filtered[i]);
    }
    const rest = filtered.filter((_, i) => i < idx || i >= idx + block.length);
    return [...block, ...rest];
  });

  readonly itemLabel = computed(() => {
    const item = this.items().find((item) => item.value === this.selectedValue());
    if (!item) return '';
    return item.label;
  });

  selectItem(value: string) {
    const newValue = this.selectedValue() === value ? undefined : value;
    const actualValue = newValue ? this.getActualValue(newValue) : undefined;
    this.selectedValueChange.emit(actualValue!);
    this.selectedValue.set(newValue);
    this.opened.set(false);
  }

  clearSearch() {
    this.searchValue.set('');
  }
}
