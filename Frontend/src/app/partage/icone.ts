import { Component, computed, input } from '@angular/core';

const TRACES = {
  maison: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  loupe: 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M16.5 16.5 21 21',
  lieu: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM9.5 9.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  liste: 'M7 4h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 4V2.8h6V4M9 10h6M9 14h6M9 18h3',
  tel: 'M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
  croix: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  boite: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9',
  grille: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
  route: 'M4 20 11 4l3 7 6 2z',
  cloche: 'M6 16V11a6 6 0 0 1 12 0v5l2 2.5H4zM10 21h4',
  panier: 'M3 5h3l2.5 10h9L20 8H7M9.5 18.5a1 1 0 1 0 .01 0M16.5 18.5a1 1 0 1 0 .01 0',
  plus: 'M12 5v14M5 12h14',
  sortie: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  corbeille: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  document: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 12h6M9 16h4',
};
export type NomIcone = keyof typeof TRACES;

@Component({
  selector: 'app-icone',
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="trace()" /></svg>`,
  styles: `
    :host { flex: none; display: inline-flex; }
    svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
  `,
})
export class Icone {
  readonly nom = input.required<NomIcone>();
  protected readonly trace = computed(() => TRACES[this.nom()]);
}
