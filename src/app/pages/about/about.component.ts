import { Component, inject, OnInit } from '@angular/core';
import { SeoService } from '@core/services/seo/seo.service';
import { SchemaService } from '@core/services/seo/schema.service';
import { SharedModule } from '@shared/shared.module';
import { SITE_ORIGIN } from '@utils/store-info';

@Component({
  selector: 'app-about',
  imports: [SharedModule],
  templateUrl: './about.component.html',
})
export class AboutComponent implements OnInit {
  private readonly seoService = inject(SeoService);
  private readonly schemaService = inject(SchemaService);

  ngOnInit(): void {
    this.schemaService.clearSchemas();
    this.seoService.setMetaTags({
      title: 'ჩვენ შესახებ | Tene',
      description:
        'ტენე ქართული ბრენდია. ვაგროვებთ პლასტმასის და სხვა ნარჩენებს, გადავამუშავებთ და ახალ პროდუქტს ვაკეთებთ.',
      url: `${SITE_ORIGIN}/about`,
    });
  }
}
