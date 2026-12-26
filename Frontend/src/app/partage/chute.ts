import { Component, input } from '@angular/core';
import { NomForme } from '../modeles';
import { Forme } from './forme';

export interface Piece {
  forme: NomForme;
  x: number;
  y: number;
  angle: number;
  taille: number;
  couleur?: string;
}

/** Médicaments qui tombent puis se posent. Décor : ignoré des lecteurs d'écran. */
@Component({
  selector: 'app-chute',
  imports: [Forme],
  template: `
    <svg [attr.viewBox]="'0 0 ' + largeur() + ' ' + hauteur()" [attr.preserveAspectRatio]="cadrage()" aria-hidden="true">
      @for (p of pieces(); track $index) {
        <g [attr.transform]="'translate(' + p.x + ' ' + p.y + ')'">
          <g class="tombe" [style.animation-delay.s]="0.1 + ($index % 12) * 0.09">
            <g [attr.transform]="'rotate(' + p.angle + ') scale(' + p.taille + ')'">
              <g [appForme]="p.forme" [couleur]="p.couleur ?? ''"></g>
            </g>
          </g>
        </g>
      }
    </svg>
  `,
  styles: `
    :host { display: block; height: 100%; }
    svg { display: block; width: 100%; height: 100%; overflow: visible; }
    .tombe { animation: tombe 0.9s both; }
    @keyframes tombe {
      0% { transform: translateY(-640px) rotate(-150deg); animation-timing-function: cubic-bezier(0.5, 0, 0.85, 0.6); }
      62% { transform: none; animation-timing-function: ease-out; }
      78% { transform: translateY(-26px) rotate(7deg); animation-timing-function: ease-in; }
      100% { transform: none; }
    }
  `,
})
export class Chute {
  readonly pieces = input.required<Piece[]>();
  readonly largeur = input(480);
  readonly hauteur = input(150);
  readonly cadrage = input('xMaxYMax meet');
}
