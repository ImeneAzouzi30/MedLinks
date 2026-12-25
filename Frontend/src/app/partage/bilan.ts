import { Component, input } from '@angular/core';

export interface Chiffre {
  nom: string;
  /** Absent : pas encore reçu, ou service en panne. */
  valeur?: number;
}

/** Quelques nombres côte à côte, en haut d'un tableau de bord. */
@Component({
  selector: 'app-bilan',
  template: `<dl>@for (c of chiffres(); track c.nom) {<div><dt>{{ c.nom }}</dt><dd>{{ c.valeur ?? '–' }}</dd></div>}</dl>`,
  styles: `
    :host { display: block; }
    dl { display: flex; flex-wrap: wrap; gap: 16px 48px; margin: 14px 0 0; padding: 20px 26px; border-radius: 34px; background: var(--pate); box-shadow: var(--relief); }
    dt { color: var(--gris); }
    dd { margin: 0; font: 800 34px var(--titres); color: var(--nuit); font-variant-numeric: tabular-nums; }
  `,
})
export class Bilan {
  readonly chiffres = input.required<Chiffre[]>();
}
