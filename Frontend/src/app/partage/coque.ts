import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ActionsCompte } from './actions-compte';
import { Chute, Piece } from './chute';
import { Icone, NomIcone } from './icone';
import { Logo } from './logo';

export interface EntreeMenu {
  texte: string;
  lien: string;
  icone: NomIcone;
  exact?: boolean;
  /** Nombre d'éléments à voir, affiché s'il n'est pas nul. */
  nombre?: number;
}

const DECOR: Piece[] = [
  { forme: 'gelule', x: 58, y: 122, angle: 6, taille: 0.95 },
  { forme: 'oblong', x: 160, y: 128, angle: -5, taille: 0.95 },
  { forme: 'rond', x: 118, y: 76, angle: 20, taille: 0.8 },
  { forme: 'rond', x: 208, y: 84, angle: -20, taille: 0.65, couleur: '#90E0EF' },
];

/** Menu latéral et contenu des espaces pharmacien et administrateur. */
@Component({
  selector: 'app-coque',
  imports: [ActionsCompte, Chute, Icone, Logo, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <aside>
      <div class="tete"><app-logo class="clair" /><span>{{ role() }}</span></div>
      <nav [attr.aria-label]="'Menu ' + role().toLowerCase()">
        @for (e of menu(); track e.lien) {
          <a [routerLink]="e.lien" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: !!e.exact }" ariaCurrentWhenActive="page"><app-icone [nom]="e.icone" /><span class="texte">{{ e.texte }}</span>@if (e.nombre) {<b>{{ e.nombre }}<span class="lecteur"> non lues</span></b>}</a>
        }
      </nav>
      <a class="site" routerLink="/"><app-icone nom="sortie" />Retour au site</a>
      <div class="decor"><app-chute [pieces]="decor" [largeur]="236" [hauteur]="150" cadrage="xMinYMax meet" /></div>
    </aside>
    <main>
      <div class="actions-page"><app-actions-compte /></div>
      <router-outlet />
    </main>
  `,
  styles: `
    :host { display: flex; min-height: 100dvh; }
    aside { position: sticky; top: 14px; min-height: calc(100dvh - 28px); align-self: flex-start; margin: 14px 0 14px 14px; border-radius: 40px; box-shadow: var(--relief-plaque); flex: 0 0 236px; box-sizing: border-box; padding: 24px 16px 0; background: var(--nuit); color: #fff; display: flex; flex-direction: column; gap: 24px; overflow: hidden; }
    .tete { padding: 0 8px; }
    .tete span { display: block; margin-top: 14px; font-size: 14px; color: var(--clair); }
    nav { display: flex; flex-direction: column; gap: 4px; }
    aside a { display: flex; align-items: center; gap: 12px; min-height: 46px; padding: 0 14px; border-radius: 99px; color: #fff; font-weight: 700; text-decoration: none; }
    aside a.actif { background: var(--clair); box-shadow: var(--relief-couleur); color: var(--nuit); }
    @media (hover: hover) { aside a:not(.actif):hover { background: #1b1d78; } }
    b { margin-left: auto; min-width: 24px; box-sizing: border-box; padding: 2px 7px; border-radius: 99px; background: #ff8a84; box-shadow: inset 2px 2px 3px rgb(255 255 255 / 0.5), inset -2px -2px 4px rgb(122 20 20 / 0.3); color: var(--nuit); font-size: 14px; text-align: center; }
    .lecteur { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .decor { width: 236px; height: 150px; margin: auto -16px 0; }
    main { flex: 1; min-width: 0; box-sizing: border-box; padding: 34px 36px 48px; }
    .actions-page { display: flex; justify-content: flex-end; margin-bottom: 16px; }
    @media (max-width: 800px) {
      :host { flex-direction: column; padding-bottom: 72px; }
      aside { position: static; min-height: 0; align-self: stretch; flex: none; flex-direction: row; align-items: center; justify-content: space-between; margin: 14px 14px 0; border-radius: 28px; padding: 10px; gap: 8px; }
      .tete span { margin-top: 2px; }
      .site { font-size: 14px; }
      .decor { display: none; }
      main { padding: 16px 20px 40px; }
      /* le menu passe en bas, le contenu commence en haut */
      nav { position: fixed; inset: auto 0 0; z-index: 15; padding: 6px 4px calc(6px + env(safe-area-inset-bottom)); display: grid; grid-auto-flow: column; grid-auto-columns: minmax(52px, 1fr); gap: 2px; overflow-x: auto; border-radius: 24px 24px 0 0; background: var(--nuit); box-shadow: 0 -8px 20px -8px rgb(3 4 94 / 0.5); }
      aside nav a { position: relative; flex-direction: column; justify-content: center; gap: 3px; min-height: 54px; padding: 0 2px; border-radius: 18px; font-size: 11px; line-height: 1.15; text-align: center; }
      nav b { position: absolute; top: 0; right: 8px; margin: 0; min-width: 20px; padding: 0 5px; font-size: 12px; }
    }
  `,
})
export class Coque {
  readonly role = input.required<string>();
  readonly menu = input.required<EntreeMenu[]>();
  protected readonly decor = DECOR;
}
