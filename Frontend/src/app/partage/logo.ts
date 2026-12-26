import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  template: `
    <a routerLink="/" aria-label="MedLinks, accueil">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <rect x="1" y="11" width="32" height="12" rx="6" fill="#00B4D8" />
        <rect class="barre" x="11" y="1" width="12" height="32" rx="6" />
        <rect class="centre" x="11" y="11" width="12" height="12" />
      </svg>MedLinks
    </a>
  `,
  styles: `
    a { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font-family: var(--titres); font-size: 24px; font-weight: 800; color: var(--nuit); }
    .barre { fill: var(--bleu); }
    .centre { fill: var(--nuit); }
    :host(.clair) a { color: #fff; }
    :host(.clair) .barre { fill: var(--clair); }
    :host(.clair) .centre { fill: #fff; }
  `,
})
export class Logo {}
