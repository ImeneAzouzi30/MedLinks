import { Component, input } from '@angular/core';

/** Message d'erreur, ou bonne nouvelle avec `succes` ; les boutons d'action se placent dans le contenu. */
@Component({
  selector: 'app-avis',
  template: `<strong>{{ titre() }}</strong>@if (texte()) {<p>{{ texte() }}</p>}<div class="actions"><ng-content /></div>`,
  host: { role: 'alert', '[class.succes]': 'succes()' },
  styles: `
    :host { display: block; padding: 20px 22px; border-radius: 28px; background: #fde0df; box-shadow: var(--relief); color: #7a1414; }
    :host(.succes) { background: #d2f3e0; color: #0a4a30; }
    strong { font-family: var(--titres); font-size: 18px; }
    p { margin: 6px 0 0; line-height: 1.5; overflow-wrap: anywhere; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
    .actions:empty { display: none; }
  `,
})
export class Avis {
  readonly titre = input.required<string>();
  readonly texte = input('');
  readonly succes = input(false);
}
