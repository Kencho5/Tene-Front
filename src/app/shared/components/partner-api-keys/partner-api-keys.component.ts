import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { PartnerApiKey, PartnerApiKeyCreated } from '@core/interfaces/partner.interface';
import { PartnersAdminService } from '@core/services/admin/partners.service';
import { PartnerService } from '@core/services/partner/partner.service';
import { ToastService } from '@core/services/toast.service';
import { CodeBlockComponent } from '@shared/components/code-block/code-block.component';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { errorMessage, formatDateTime } from '@utils/companies';
import { partnerApiBaseUrl } from '@utils/partners';

@Component({
  selector: 'app-partner-api-keys',
  imports: [
    CodeBlockComponent,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmInputImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmTableImports,
  ],
  templateUrl: './partner-api-keys.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerApiKeysComponent {
  private readonly partnerService = inject(PartnerService);
  private readonly partnersAdminService = inject(PartnersAdminService);
  private readonly toastService = inject(ToastService);
  private readonly document = inject(DOCUMENT);

  readonly partnerId = input<number | null>(null);

  readonly formatDateTime = formatDateTime;

  private readonly origin = this.document.location?.origin ?? '';
  readonly docsUrl = `${this.origin}/partner/docs`;
  readonly apiUrl = partnerApiBaseUrl(this.origin);

  readonly keysResource = rxResource({
    params: () => ({ partnerId: this.partnerId() }),
    stream: ({ params }) =>
      params.partnerId === null
        ? this.partnerService.listApiKeys()
        : this.partnersAdminService.listApiKeys(params.partnerId),
  });

  readonly keys = computed<PartnerApiKey[]>(() => (this.keysResource.hasValue() ? this.keysResource.value() : []));

  readonly keyName = signal('');
  readonly isCreating = signal(false);
  readonly created = signal<PartnerApiKeyCreated | null>(null);

  readonly keyToRevoke = signal<PartnerApiKey | null>(null);
  readonly isRevoking = signal(false);

  readonly feedUrl = computed(() => {
    const key = this.created();
    return key ? `${this.apiUrl}/feed.json?api_key=${key.secret}` : '';
  });

  createKey(): void {
    const name = this.keyName().trim();
    if (!name || this.isCreating()) return;

    this.isCreating.set(true);
    this.request(
      (partnerId) => this.partnersAdminService.createApiKey(partnerId, name),
      () => this.partnerService.createApiKey(name),
    ).subscribe({
      next: (key) => {
        this.isCreating.set(false);
        this.keyName.set('');
        this.created.set(key);
        this.keysResource.reload();
      },
      error: (error) => {
        this.isCreating.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'გასაღების შექმნა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  confirmRevoke(): void {
    const key = this.keyToRevoke();
    if (!key || this.isRevoking()) return;

    this.isRevoking.set(true);
    this.request(
      (partnerId) => this.partnersAdminService.revokeApiKey(partnerId, key.id),
      () => this.partnerService.revokeApiKey(key.id),
    ).subscribe({
      next: () => {
        this.isRevoking.set(false);
        this.keyToRevoke.set(null);
        if (this.created()?.id === key.id) this.created.set(null);
        this.toastService.add('წარმატება', 'გასაღები გაუქმდა', 3000, 'success');
        this.keysResource.reload();
      },
      error: (error) => {
        this.isRevoking.set(false);
        this.keyToRevoke.set(null);
        this.toastService.add('შეცდომა', errorMessage(error, 'გაუქმება ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  closeRevokeDialog(): void {
    if (!this.isRevoking()) this.keyToRevoke.set(null);
  }

  async copy(text: string, label: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toastService.add('დაკოპირდა', label, 2000, 'success');
    } catch {
      this.toastService.add('შეცდომა', 'კოპირება ვერ მოხერხდა', 3000, 'error');
    }
  }

  private request<T>(admin: (partnerId: number) => Observable<T>, own: () => Observable<T>): Observable<T> {
    const partnerId = this.partnerId();
    return partnerId === null ? own() : admin(partnerId);
  }
}
