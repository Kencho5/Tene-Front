import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';

@Component({
  selector: 'app-admin-dialog',
  imports: [HlmButtonImports, HlmDialogImports, HlmSpinnerImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-dialog [state]="open() ? 'open' : 'closed'" (closed)="onClosed()">
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        [showCloseButton]="false"
        [style.--dialog-w.px]="maxWidth()"
        class="flex max-h-[92dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-(--dialog-w)"
      >
        <form (submit)="$event.preventDefault(); submitted.emit()" novalidate class="flex min-h-0 flex-1 flex-col">
          <div class="flex items-start justify-between gap-4 px-6 pt-6">
            <hlm-dialog-header class="min-w-0">
              <h2 hlmDialogTitle class="font-body text-base font-semibold">{{ title() }}</h2>
              @if (description()) {
                <p hlmDialogDescription>{{ description() }}</p>
              }
            </hlm-dialog-header>
            <button
              hlmBtn
              variant="ghost"
              size="icon-sm"
              type="button"
              hlmDialogClose
              aria-label="დახურვა"
              class="text-muted-foreground -mt-1 -me-2 shrink-0"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M12 4 4 12M4 4l8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
              </svg>
            </button>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5 empty:hidden">
            <ng-content />
          </div>

          @if (submitText()) {
            <hlm-dialog-footer class="border-border bg-muted/50 border-t px-6 py-4">
              <button hlmBtn variant="outline" type="button" hlmDialogClose>გაუქმება</button>
              <button
                hlmBtn
                type="submit"
                [disabled]="busy()"
                [class]="danger() ? 'bg-destructive hover:bg-valencia-70 text-white' : ''"
              >
                @if (busy()) {
                  <hlm-spinner class="size-4" />
                }
                {{ submitText() }}
              </button>
            </hlm-dialog-footer>
          }
        </form>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class AdminDialogComponent {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly submitText = input<string>('შენახვა');
  readonly busy = input<boolean>(false);
  readonly danger = input<boolean>(false);
  readonly maxWidth = input<number>(480);

  readonly closed = output<void>();
  readonly submitted = output<void>();

  onClosed(): void {
    if (this.open()) this.closed.emit();
  }
}
