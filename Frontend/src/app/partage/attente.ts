import { Component, input } from '@angular/core';
import { Forme } from './forme';

/** Gélule qui tourne pendant un chargement. */
@Component({
  selector: 'app-attente',
  imports: [Forme],
  template: `
    <svg viewBox="-70 -70 140 140" aria-hidden="true">
      <circle r="66" />
      <g class="tourne"><g appForme="gelule" couleur2="#0077B6"></g></g>
    </svg>
    <div><h2>{{ titre() }}</h2>@if (texte()) {<p>{{ texte() }}</p>}</div>
  `,
  host: { role: 'status' },
  styles: `
    :host { padding: 28px 0 48px; display: flex; flex-wrap: wrap; align-items: center; gap: 20px 32px; animation: apparait 0.2s 0.25s both; }
    svg { width: 112px; height: 112px; }
    circle { fill: #cfeefa; }
    h2 { margin: 0; font-size: 28px; }
    p { margin: 6px 0 0; font-size: 18px; color: var(--gris); }
    .tourne { animation: tourne 1.6s cubic-bezier(0.77, 0, 0.175, 1) infinite; }
    @keyframes tourne { to { transform: rotate(360deg); } }
    @keyframes apparait { from { opacity: 0; } }
  `,
})
export class Attente {
  readonly titre = input('Chargement');
  readonly texte = input('');
}
