import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CodeBlockComponent } from '@shared/components/code-block/code-block.component';
import { PartnerApiKeysComponent } from '@shared/components/partner-api-keys/partner-api-keys.component';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { partnerApiBaseUrl } from '@utils/partners';

@Component({
  selector: 'app-partner-integration',
  imports: [RouterLink, CodeBlockComponent, PartnerApiKeysComponent, HlmButtonImports],
  templateUrl: './partner-integration.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerIntegrationComponent {
  readonly baseUrl = partnerApiBaseUrl(inject(DOCUMENT).location?.origin ?? '');
  readonly exampleFeed = `${this.baseUrl}/feed.json?api_key=tp_...`;
}
