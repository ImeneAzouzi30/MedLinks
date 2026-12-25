import { Component, input } from '@angular/core';
import { NomForme } from '../modeles';
import { Forme } from './forme';

/** Médaillon d'un médicament : sa photo, ou un dessin s'il n'en a pas. */
@Component({
  selector: 'app-dessin',
  imports: [Forme],
  host: { '[class.photo]': '!!image()' },
  template: `
    @if (image(); as src) {
      <img [src]="src" alt="" loading="lazy" />
    } @else {
      <svg viewBox="-60 -52 120 104" aria-hidden="true">
        <g [attr.transform]="forme() === 'gelule' ? 'rotate(-32)' : null">
          <g [appForme]="forme()" couleur2="#0077B6"></g>
        </g>
      </svg>
    }
  `,
  styles: `
    :host { flex: none; width: 92px; height: 66px; border-radius: 99px; background: var(--fond-dessin, var(--pale)); box-shadow: var(--creux); display: flex; align-items: center; justify-content: center; }
    :host(.photo) { box-sizing: border-box; height: 76px; padding: 6px; border-radius: 22px; background: #fff; }
    img { width: 100%; height: 100%; object-fit: contain; transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
    svg { width: 66px; height: 57px; overflow: visible; transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
    @media (hover: hover) { :host-context(a:hover) svg { transform: rotate(-14deg) scale(1.12); } :host-context(a:hover) img { transform: scale(1.1); } }
  `,
})
export class Dessin {
  readonly forme = input.required<NomForme>();
  readonly image = input<string | null>();
}
