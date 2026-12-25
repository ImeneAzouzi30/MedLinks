import { Component, computed, input } from '@angular/core';

const PATHS: Record<string, string> = {
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7zM8.5 8.5l7 7',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  cart: 'M3 5h3l2.5 10h9L20 8H7M9.5 18.5a1 1 0 1 0 .01 0M16.5 18.5a1 1 0 1 0 .01 0',
  back: 'M19 12H5M11 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5 9-10',
  rx: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  swap: 'M4 8h15l-4-4M20 16H5l4 4',
};

@Component({
  selector: 'app-icon',
  template: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="d()" /></svg>`,
  styles: `:host { display: inline-flex; }`,
})
export class Icon {
  name = input.required<string>();
  d = computed(() => PATHS[this.name()]);
}
