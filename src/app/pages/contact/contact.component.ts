import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '@core/services/seo/seo.service';
import { SchemaService } from '@core/services/seo/schema.service';
import { SharedModule } from '@shared/shared.module';
import { retailers } from '@utils/retailers';
import { SITE_ORIGIN } from '@utils/store-info';

@Component({
  selector: 'app-contact',
  imports: [SharedModule],
  templateUrl: './contact.component.html',
})
export class ContactComponent implements OnInit {
  private readonly seoService = inject(SeoService);
  private readonly schemaService = inject(SchemaService);

  readonly retailers = retailers;

  ngOnInit(): void {
    this.schemaService.clearSchemas();
    this.seoService.setMetaTags({
      title: 'კონტაქტი: მისამართი, ტელეფონი, სამუშაო საათები | Tene',
      description:
        'ტენეს მაღაზია: თბილისი, სოხუმის ქუჩა 4/6ა. ტელეფონი 032 212 12 02. ვმუშაობთ ორშაბათიდან შაბათის ჩათვლით, 9:00-დან 18:00-მდე.',
      url: `${SITE_ORIGIN}/contact`,
    });
  }
}
