import { Directive } from '@angular/core';
import { BrnAutocompleteContent } from '@spartan-ng/brain/autocomplete';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: '[hlmAutocompleteContent],hlm-autocomplete-content',
  exportAs: 'hlmAutocompleteContent',
  hostDirectives: [BrnAutocompleteContent],
})
export class HlmAutocompleteContent {
  constructor() {
    classes(
      () =>
        'bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 ring-foreground/5 max-h-96 min-w-36 overflow-hidden rounded-xl shadow-lg ring-1 duration-100 group/autocomplete-content flex w-(--brn-autocomplete-width) flex-col p-0',
    );
  }
}
