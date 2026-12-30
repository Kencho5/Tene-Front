import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core';
import { ReferralQuote } from '@core/interfaces/referral.interface';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'app-referral-code',
  imports: [SharedModule],
  templateUrl: './referral-code.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class ReferralCodeComponent {
  readonly code = input<string>('');
  readonly quote = input<ReferralQuote | null>(null);
  readonly price = input<number | null>(null);
  readonly loading =input<boolean>(false);
  readonly error = input<string>('');

  readonly applied = output<string>();
  readonly removed = output<void>();

  readonly draft = linkedSignal(() => this.code());

  submit(event: Event): void {
    event.preventDefault();
    const code = this.draft().trim();
    if (code && !this.loading()) this.applied.emit(code);
  }
}
