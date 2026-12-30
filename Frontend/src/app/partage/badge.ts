import { Component, computed, input } from '@angular/core';

const BADGES = {
  EN_ATTENTE: ['En attente', 'ambre'],
  CONFIRMEE: ['Confirmée', 'vert'],
  REFUSEE: ['Refusée', 'rouge'],
  ANNULEE: ['Annulée', 'neutre'],
  EXPIREE: ['Expirée', 'neutre'],
  RETIREE: ['Remise', 'ciel'],
  RESERVEE: ['Réservée', 'vert'],
  VALIDEE: ['Validée', 'vert'],
  REJETEE: ['Rejetée', 'rouge'],
  DESACTIVEE: ['Désactivée', 'neutre'],
  EN_STOCK: ['En stock', 'vert'],
  FAIBLE: ['Stock faible', 'ambre'],
  RUPTURE: ['Rupture', 'rouge'],
  JOUR: ['Pharmacie de jour', 'ciel'],
  NUIT: ['Pharmacie de nuit', 'nuit'],
  GARDE: ['De garde', 'garde'],
  OUVERTE: ['Ouverte', 'vert'],
  FERMEE: ['Fermée', 'neutre'],
};
export type NomBadge = keyof typeof BADGES;

@Component({
  selector: 'app-badge',
  template: `{{ badge()[0] }}`,
  host: { '[class]': '"ton-" + badge()[1]' },
  styles: `
    :host { display: inline-block; padding: 4px 11px; border-radius: 99px; font-size: 13px; font-weight: 700; white-space: nowrap; box-shadow: 0 3px 6px -2px rgb(2 62 138 / 0.25), inset 2px 2px 3px rgb(255 255 255 / 0.75), inset -2px -2px 4px rgb(3 4 94 / 0.12); }
    :host(.ton-ambre) { color: #7a4300; background: #fff0d2; }
    :host(.ton-vert) { color: #0a5637; background: #dcf5e7; }
    :host(.ton-rouge) { color: #9b1c1c; background: #fde6e6; }
    :host(.ton-neutre) { color: #414d63; background: #e9eef4; }
    :host(.ton-ciel) { color: var(--fonce); background: #ddf3fa; }
    :host(.ton-nuit) { color: #fff; background: var(--nuit); box-shadow: inset 2px 2px 4px rgb(255 255 255 / 0.3); }
    :host(.ton-garde) { color: var(--nuit); background: var(--clair); }
  `,
})
export class Badge {
  readonly nom = input.required<NomBadge>();
  protected readonly badge = computed(() => BADGES[this.nom()]);
}
