import { Component, signal } from '@angular/core';

/** Frise de comprimés et plaquettes (bannières et menu admin). */
@Component({
  selector: 'app-pills',
  template: `
  <svg viewBox="0 0 320 110" aria-hidden="true">
    <rect x="6" y="72" width="62" height="28" rx="14" fill="#00b4d8"/><path d="M37 77v18" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <circle cx="96" cy="72" r="25" fill="#0077b6"/><path d="M80 66l32 12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <g transform="rotate(-12 160 62)"><rect x="126" y="36" width="70" height="52" rx="10" fill="#0077b6"/>
      <g fill="#fff"><circle cx="142" cy="52" r="8"/><circle cx="161" cy="52" r="8"/><circle cx="180" cy="52" r="8"/><circle cx="142" cy="72" r="8"/><circle cx="161" cy="72" r="8"/></g>
      <circle cx="180" cy="72" r="8" fill="#ef525b"/></g>
    <g transform="rotate(-18 240 62)"><rect x="200" y="46" width="84" height="34" rx="17" fill="#fff"/><path d="M242 46h25a17 17 0 0 1 0 34h-25z" fill="#ef525b"/></g>
    <circle cx="226" cy="22" r="19" fill="#04045e"/><path d="M215 30l22-16" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="262" y="80" width="52" height="24" rx="12" fill="#0077b6"/><path d="M288 85v14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  styles: `:host { display: block; } svg { width: 100%; display: block; }`,
})
export class Pills {}

/** Illustration animée de l'accueil : une gélule s'ouvre au-dessus du référentiel. */
@Component({
  selector: 'app-hero-art',
  template: `
  <svg viewBox="0 0 420 340" aria-hidden="true" [class.paused]="paused()">
    <g class="float"><path d="M112 98V48a38 38 0 0 1 76 0v50z" fill="#f4fbff" stroke="#0077b6" stroke-width="4" transform="rotate(14 150 62)"/></g>
    <g class="float late"><path d="M258 62h76v50a38 38 0 0 1-76 0z" fill="#ef525b" transform="rotate(-48 296 100)"/></g>
    <g class="drops">
      <circle cx="178" cy="128" r="9" fill="#00b4d8"/><circle cx="204" cy="152" r="8" fill="#ef525b"/><circle cx="226" cy="132" r="7" fill="#04045e"/>
      <circle cx="240" cy="172" r="8" fill="#ef525b"/><circle cx="196" cy="188" r="7" fill="#0077b6"/><circle cx="222" cy="205" r="6" fill="#00b4d8"/>
    </g>
    <ellipse cx="210" cy="312" rx="170" ry="18" fill="#04045e" opacity=".08"/>
    <g><rect x="68" y="220" width="92" height="88" rx="14" fill="#fff"/><rect x="68" y="220" width="92" height="28" rx="12" fill="#0077b6"/><path d="M107 261h14v12h12v14h-12v12h-14v-12H95v-14h12z" fill="#0077b6"/></g>
    <g><rect x="172" y="236" width="86" height="72" rx="14" fill="#fff"/><rect x="172" y="236" width="86" height="24" rx="11" fill="#ef525b"/><rect x="190" y="274" width="50" height="9" rx="4.5" fill="#90e0ef"/><rect x="190" y="289" width="34" height="9" rx="4.5" fill="#caf0f8"/></g>
    <g><rect x="284" y="196" width="46" height="26" rx="6" fill="#04045e"/><rect x="270" y="218" width="74" height="90" rx="18" fill="#00b4d8"/><rect x="278" y="244" width="58" height="42" rx="8" fill="#fff"/><path d="M302 254h10v7h7v10h-7v7h-10v-7h-7v-10h7z" fill="#04045e"/></g>
  </svg>
  <label><input type="checkbox" (change)="paused.set($any($event.target).checked)"> Arrêter l'animation</label>`,
  styles: `
    :host { display: block; text-align: right; } svg { width: 100%; max-height: 360px; display: block; }
    .float { animation: float 4s ease-in-out infinite alternate; } .late { animation-delay: -2s; }
    .drops circle { animation: drop 2.6s ease-in infinite; } .drops circle:nth-child(2n) { animation-delay: -.9s; } .drops circle:nth-child(3n) { animation-delay: -1.7s; }
    .paused * { animation-play-state: paused !important; }
    label { font-size: 12.5px; font-weight: 700; color: var(--blue); cursor: pointer; }
    @keyframes float { to { translate: 0 10px; } }
    @keyframes drop { from { translate: 0 -12px; opacity: 0; } 25% { opacity: 1; } to { translate: 0 34px; opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .float, .drops circle { animation: none; } label { display: none; } }`,
})
export class HeroArt {
  paused = signal(false);
}
