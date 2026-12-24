import { Component, input } from '@angular/core';

/** Jauge en forme de gélule : temps restant ou niveau de stock. */
@Component({
  selector: 'app-jauge',
  template: `<span class="niveau" [style.width.%]="valeur()" [class.vide]="!valeur()"></span>`,
  host: { role: 'img', '[attr.aria-label]': 'libelle()', '[class]': 'ton()' },
  styles: `
    :host { --ton: var(--bleu); display: inline-block; vertical-align: middle; width: 96px; height: 20px; padding: 3px; box-sizing: border-box; border: 2px solid var(--ton); border-radius: 99px; background: #fff; box-shadow: var(--creux); }
    :host(.attention) { --ton: #b86a00; }
    :host(.alerte) { --ton: #c2303a; }
    :host(.longue) { width: 200px; max-width: 100%; }
    .niveau { display: block; height: 100%; min-width: 10px; border-radius: 99px; background: var(--ton); box-shadow: inset 1px 2px 3px rgb(255 255 255 / 0.5), inset -1px -2px 3px rgb(3 4 94 / 0.3); animation: niveau 1.1s cubic-bezier(0.23, 1, 0.32, 1) 0.25s both; }
    .vide { min-width: 0; }
    @keyframes niveau { from { clip-path: inset(0 100% 0 0 round 99px); } to { clip-path: inset(0 0 0 0 round 99px); } }
  `,
})
export class Jauge {
  readonly valeur = input.required<number>();
  readonly libelle = input.required<string>();
  readonly ton = input<'' | 'attention' | 'alerte' | 'longue'>('');
}
