import { Component, input } from '@angular/core';

/** Ticket de retrait : une gélule dont les deux moitiés s'emboîtent. */
@Component({
  selector: 'app-ticket',
  template: `
    <div class="moities">
      <div class="code"><span>Code de retrait</span><strong>{{ code() }}</strong><b>{{ etat() }}</b></div>
      <div class="produit"><h3>{{ medicament() }}</h3><p>{{ detail() }}</p><ng-content select="[infos]" /><div class="actions"><ng-content /></div></div>
    </div>
  `,
  styles: `
    :host { display: block; overflow: hidden; border-radius: 72px; box-shadow: 0 16px 28px -10px rgb(3 4 94 / 0.45); }
    .moities { display: flex; flex-wrap: wrap; gap: 5px; }
    .moities > div { box-sizing: border-box; padding: 28px 32px 28px 52px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; }
    .code { flex: 3 1 270px; background: var(--nuit); box-shadow: inset 8px 8px 16px rgb(255 255 255 / 0.22), inset 0 -10px 16px rgb(0 0 0 / 0.35); color: #fff; animation: gauche 0.7s cubic-bezier(0.23, 1, 0.32, 1) 0.35s both; }
    .code span { color: var(--clair); }
    .code strong { font-family: var(--titres); font-size: clamp(32px, 9vw, 42px); line-height: 1.15; font-weight: 800; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .code b { margin-top: 6px; }
    .produit { flex: 2 1 250px; background: #ff8a85; box-shadow: inset 0 8px 14px rgb(255 255 255 / 0.45), inset -8px -10px 16px rgb(155 28 28 / 0.28); color: var(--nuit); animation: droite 0.7s cubic-bezier(0.23, 1, 0.32, 1) 0.35s both; }
    h3 { margin: 0; font-size: 22px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .actions:empty { display: none; }
    p { margin: 2px 0 0; }
    /* plusieurs coupons l'un sous l'autre : code, médicament, puis les boutons en colonne */
    :host(.petit) { border-radius: 32px; }
    :host(.petit) .moities { height: 100%; gap: 4px; }
    :host(.petit) .moities > div { padding: 20px 28px; }
    :host(.petit) .code { flex: 0 0 290px; font-size: 14px; }
    :host(.petit) .code strong { font-size: 27px; }
    :host(.petit) .code b { margin-top: 2px; }
    :host(.petit) .produit { flex: 1 1 0; min-width: 0; display: grid; grid-template: auto auto 1fr / minmax(0, 1fr) 236px; column-gap: 28px; font-size: 15px; }
    :host(.petit) .actions { grid-area: 1 / 2 / span 3; align-self: center; display: grid; margin: 0; }
    :host(.petit) h3 { font-size: 20px; }
    @media (max-width: 800px) {
      :host(.petit) .moities > div { flex: 1 1 100%; }
      :host(.petit) .produit { grid-template-columns: minmax(0, 1fr); }
      :host(.petit) .actions { grid-area: auto; align-self: auto; margin-top: 14px; }
    }
    @keyframes gauche { from { transform: translateX(-46px); } }
    @keyframes droite { from { transform: translateX(46px); } }
  `,
})
export class Ticket {
  readonly code = input.required<string>();
  readonly medicament = input.required<string>();
  readonly detail = input.required<string>();
  readonly etat = input.required<string>();
}
