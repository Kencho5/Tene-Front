import { Directive } from '@angular/core';
import { BrnAutocompleteList } from '@spartan-ng/brain/autocomplete';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: '[hlmAutocompleteList]',
  exportAs: 'hlmAutocompleteList',
  hostDirectives: [
    { directive: BrnAutocompleteList, inputs: ['id', 'aria-label', 'aria-labelledby'] },
  ],
  host: { 'data-slot': 'autocomplete-list' },
})
export class HlmAutocompleteList {
  constructor() {
    classes(
      () =>
        'no-scrollbar max-h-96 scroll-py-1.5 p-1.5data-empty:p-0 overflow-y-auto overscroll-contain',
    );
  }
}
