import { Component, input } from '@angular/core';
import { NomForme } from '../modeles';

/** Forme de médicament, à poser sur un <g> dans un SVG. */
@Component({
  selector: '[appForme]',
  template: `
    @switch (appForme()) {
      @case ('gelule') {
        <svg:path d="M0-24h34a24 24 0 0 1 0 48H0z" [attr.fill]="couleur() || '#F2555A'" />
        <svg:path d="M0-24h-34a24 24 0 0 0 0 48H0z" [attr.fill]="couleur2()" />
        <svg:path d="M12-14h20" stroke="#fff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round" />
        <svg:rect x="-58" y="-24" width="116" height="48" rx="24" fill="url(#volume)" />
      }
      @case ('rond') {
        <svg:circle r="30" [attr.fill]="couleur() || '#0077B6'" />
        <svg:path d="M-19 0h38" stroke="#fff" stroke-width="5" stroke-linecap="round" />
        <svg:circle r="30" fill="url(#volume)" />
      }
      @case ('oblong') {
        <svg:rect x="-42" y="-18" width="84" height="36" rx="18" [attr.fill]="couleur() || '#00B4D8'" />
        <svg:path d="M0-10v20" stroke="#fff" stroke-width="5" stroke-linecap="round" />
        <svg:rect x="-42" y="-18" width="84" height="36" rx="18" fill="url(#volume)" />
      }
      @case ('plaquette') {
        <svg:rect x="-40" y="-29" width="80" height="58" rx="9" fill="#0077B6" />
        <svg:g fill="#fff">
          <svg:circle cx="-22" cy="-12" r="8.5" /><svg:circle cy="-12" r="8.5" /><svg:circle cx="22" cy="-12" r="8.5" />
          <svg:circle cx="-22" cy="12" r="8.5" /><svg:circle cy="12" r="8.5" />
        </svg:g>
        <svg:circle cx="22" cy="12" r="8.5" fill="#F2555A" />
        <svg:rect x="-40" y="-29" width="80" height="58" rx="9" fill="url(#volume)" />
      }
      @case ('flacon') {
        <svg:rect x="-15" y="-44" width="30" height="16" rx="4" fill="#03045E" />
        <svg:path d="M-20-26h40l10 13v44a9 9 0 0 1-9 9h-42a9 9 0 0 1-9-9v-44z" fill="#00B4D8" />
        <svg:path d="M-30-6h60v27h-60z" fill="#fff" />
        <svg:path d="M-4-2h8v6h6v8H4v6h-8v-6h-6V4h6z" fill="#F2555A" />
        <svg:path d="M-20-26h40l10 13v44a9 9 0 0 1-9 9h-42a9 9 0 0 1-9-9v-44z" fill="url(#volume)" />
      }
      @case ('spray') {
        <svg:path d="M-30-42h42v15H-6v10h-24z" fill="#03045E" />
        <svg:rect x="-28" y="-14" width="42" height="56" rx="8" fill="#0077B6" />
        <svg:path d="M-28 6h42v18h-42z" fill="#fff" />
        <svg:path d="M22-38l14-6M22-32h17M22-26l14 6" stroke="#F2555A" stroke-width="4.5" stroke-linecap="round" />
        <svg:rect x="-28" y="-14" width="42" height="56" rx="8" fill="url(#volume)" />
      }
    }
  `,
})
export class Forme {
  readonly appForme = input.required<NomForme>();
  readonly couleur = input('');
  readonly couleur2 = input('#FFFFFF');
}
