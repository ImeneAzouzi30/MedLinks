import { Component, input } from '@angular/core';
import { Chute, Piece } from './chute';

const DECOR: Piece[] = [
  { forme: 'oblong', x: 60, y: 130, angle: 4, taille: 1.1 },
  { forme: 'rond', x: 148, y: 116, angle: 20, taille: 1.1 },
  { forme: 'plaquette', x: 236, y: 112, angle: -8, taille: 1.2 },
  { forme: 'gelule', x: 346, y: 118, angle: -14, taille: 1.25 },
  { forme: 'oblong', x: 440, y: 130, angle: 176, taille: 1.05, couleur: '#0077B6' },
  { forme: 'rond', x: 300, y: 48, angle: -30, taille: 0.95, couleur: '#03045E' },
];

/** Titre de page de l'espace client. */
@Component({
  selector: 'app-bandeau',
  imports: [Chute],
  template: `
    <div class="cadre">
      <div class="texte"><h1>{{ titre() }}</h1><p>{{ sousTitre() }}</p></div>
      <div class="decor"><app-chute [pieces]="decor" /></div>
    </div>
  `,
  styles: `
    :host { display: block; width: calc(100% - 32px); max-width: 1240px; box-sizing: border-box; margin: 18px auto 0; border-radius: 48px; background: #cfeefa; box-shadow: var(--relief); color: var(--nuit); overflow: hidden; }
    .cadre { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0 40px; }
    .texte { flex: 1 1 440px; min-width: 0; padding: 38px 0 36px; }
    h1 { margin: 0; font-size: clamp(36px, 5vw, 48px); line-height: 1.08; letter-spacing: -0.01em; overflow-wrap: anywhere; }
    p { margin: 8px 0 0; font-size: 19px; min-height: 1.4em; }
    .decor { flex: 1 1 320px; max-width: 480px; min-width: 0; height: 150px; }
    @media (max-width: 600px) { .texte { flex-basis: 100%; } .texte { padding-block: 22px; } .decor { display: none; } }
  `,
})
export class Bandeau {
  readonly titre = input.required<string>();
  readonly sousTitre = input('');
  protected readonly decor = DECOR;
}
