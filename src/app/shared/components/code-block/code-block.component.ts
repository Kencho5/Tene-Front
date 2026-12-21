import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ToastService } from '@core/services/toast.service';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  selector: 'app-code-block',
  imports: [HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: `
    <div class="border-border overflow-hidden rounded-xl border">
      <div class="border-border flex items-center justify-between gap-3 border-b py-1 pr-1 pl-4">
        <span class="text-platinum-60 text-[13px]">{{ title() }}</span>
        <button hlmBtn variant="ghost" size="sm" type="button" (click)="copy()">კოპირება</button>
      </div>
      <pre
        tabindex="0"
        [attr.aria-label]="title()"
        class="bg-platinum-10 text-platinum-90 max-h-96 overflow-auto p-4 font-mono text-[13px] leading-relaxed"
        >{{ code() }}</pre
      >
    </div>
  `,
})
export class CodeBlockComponent {
  private readonly toastService = inject(ToastService);

  readonly title = input.required<string>();
  readonly code = input.required<string>();

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.code());
      this.toastService.add('დაკოპირდა', '', 2000, 'success');
    } catch {
      this.toastService.add('შეცდომა', 'კოპირება ვერ მოხერხდა', 3000, 'error');
    }
  }
}
