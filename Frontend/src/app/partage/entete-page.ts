import { Component, input } from '@angular/core';

/** Titre d'un écran professionnel, avec ses actions à droite. */
@Component({
  selector: 'app-entete-page',
  template: `<div><h1>{{ titre() }}</h1><p>{{ sousTitre() }}</p></div><ng-content />`,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 26px; }
    div { min-width: 0; }
    h1 { margin: 0; font-size: clamp(32px, 4vw, 42px); line-height: 1.1; letter-spacing: -0.01em; }
    p { margin: 6px 0 0; color: var(--gris); }
  `,
})
export class EntetePage {
  readonly titre = input.required<string>();
  readonly sousTitre = input('');
}
