import { ChangeDetectionStrategy, Component, DOCUMENT, afterNextRender, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/services/auth/auth-service.service';
import { TBILISI_REGIONS } from '@pages/checkout/checkout.config';
import { georgianCities } from '@shared/components/address-form-modal/georgian-cities';
import { CodeBlockComponent } from '@shared/components/code-block/code-block.component';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { organizationTypes } from '@utils/organizationTypes';
import { ORDER_STATUS_LABELS, partnerApiBaseUrl } from '@utils/partners';
import {
  DOC_ERRORS,
  DOC_ERRORS_INTRO,
  DOC_ERROR_EXAMPLE,
  DOC_INTRO,
  DOC_KEY_WARNING,
  buildDocGroups,
} from './partner-docs.data';

const DOCS_PATH = '/partner/docs';

@Component({
  selector: 'app-partner-docs',
  imports: [RouterLink, CodeBlockComponent, HlmTableImports],
  templateUrl: './partner-docs.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartnerDocsComponent {
  private readonly document = inject(DOCUMENT);

  readonly isPartner = inject(AuthService).isPartner;
  readonly intro = DOC_INTRO;
  readonly keyWarning = DOC_KEY_WARNING;
  readonly errorsIntro = DOC_ERRORS_INTRO;
  readonly baseUrl = partnerApiBaseUrl(this.document.location?.origin ?? '');
  readonly groups = buildDocGroups(this.baseUrl);
  readonly errors = DOC_ERRORS;
  readonly errorExample = DOC_ERROR_EXAMPLE;
  readonly authExample = `curl '${this.baseUrl}/products?limit=1' \\\n  -H 'X-API-Key: tp_...'`;

  readonly valueLists = [
    { title: 'ქალაქები', field: 'city', items: georgianCities },
    { title: 'თბილისის რაიონები', field: 'region', items: TBILISI_REGIONS },
    { title: 'სამართლებრივი ფორმები', field: 'organization_type', items: organizationTypes },
    {
      title: 'შეკვეთის სტატუსები',
      field: 'status',
      items: Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
    },
  ];

  readonly contents = [
    { title: 'საწყისი', links: [{ id: 'auth', title: 'ავტორიზაცია' }] },
    ...this.groups.map((group) => ({
      title: group.title,
      links: group.endpoints.map(({ id, title }) => ({ id, title })),
    })),
    {
      title: 'ცნობარი',
      links: [
        { id: 'errors', title: 'შეცდომები' },
        { id: 'values', title: 'მნიშვნელობები' },
      ],
    },
  ];

  constructor() {
    afterNextRender(() => {
      const id = this.document.location.hash.slice(1);
      if (id) this.document.getElementById(id)?.scrollIntoView();
    });
  }

  href(id: string): string {
    return `${DOCS_PATH}#${id}`;
  }

  goTo(event: MouseEvent, id: string): void {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    this.document.getElementById(id)?.scrollIntoView();
    const history = this.document.defaultView?.history;
    history?.replaceState(history.state, '', this.href(id));
  }}
