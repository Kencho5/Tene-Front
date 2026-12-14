import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '@core/services/seo/seo.service';
import { SchemaService } from '@core/services/seo/schema.service';
import { SharedModule } from '@shared/shared.module';
import { binCards } from '@utils/binCards';
import { SITE_ORIGIN } from '@utils/store-info';

@Component({
  selector: 'app-bins',
  imports: [SharedModule],
  templateUrl: './bins.component.html',
})
export class BinsComponent implements OnInit {
  private readonly seoService = inject(SeoService);
  private readonly schemaService = inject(SchemaService);

  binCards = binCards;

  ngOnInit(): void {
    this.schemaService.clearSchemas();
    this.seoService.setMetaTags({
      title: 'ტენეს მწვანე ურნები | Tene',
      description:
        'გაიგეთ, რა არის ტენეს მწვანე ურნები და როგორ ვაგროვებთ და გადავამუშავებთ ნარჩენებს საქართველოში.',
      url: `${SITE_ORIGIN}/bins`,
    });
  }
}
