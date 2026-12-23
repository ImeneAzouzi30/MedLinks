import { Component, input } from '@angular/core';
import { NomForme } from '../modeles';
import { Forme } from './forme';

/** Médaillon d'un médicament. */
@Component({
  selector: 'app-dessin',
  imports: [Forme],
  template: `
    <svg viewBox="-60 -52 120 104" aria-hidden="true">
      <g [attr.transform]="forme() === 'gelule' ? 'rotate(-32)' : null">
        <g [appForme]="forme()" couleur2="#0077B6"></g>
      </g>
    </svg>
  `,
  styles: `
    :host { flex: none; width: 92px; height: 66px; border-radius: 99px; background: var(--fond-dessin, var(--pale)); box-shadow: var(--creux); display: flex; align-items: center; justify-content: center; }
    svg { width: 66px; height: 57px; overflow: visible; transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
    @media (hover: hover) { :host-context(a:hover) svg { transform: rotate(-14deg) scale(1.12); } }
  `,
})
export class Dessin {
  readonly forme = input.required<NomForme>();
}
