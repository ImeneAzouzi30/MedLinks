import { Component, computed, input } from '@angular/core';
import { Medicine } from '../core/models';

/** Boîte de médicament illustrée : couleur selon la catégorie, contenu selon la forme. */
@Component({
  selector: 'app-pack',
  template: `
  @if (m().imageUrl) { <img loading="lazy" [src]="m().imageUrl" [alt]="m().name" style="width:100%;height:100%;object-fit:contain;border-radius:12px"> } @else {
  <svg viewBox="0 0 64 64" role="img" [attr.aria-label]="m().form">
    <ellipse cx="33" cy="58" rx="25" ry="3.5" fill="#04045e" opacity=".12"/>
    <path d="M42 12l8 5v34l-8 5z" [attr.fill]="color()[1]"/>
    <path d="M8 12l8-5h34l-8 5z" [attr.fill]="color()[0]" opacity=".55"/>
    <rect x="8" y="12" width="34" height="44" rx="3" fill="#fff"/>
    <path d="M8 15a3 3 0 0 1 3-3h28a3 3 0 0 1 3 3v11H8z" [attr.fill]="color()[0]"/>
    <path d="M22.500 14.5h5v3.500h3.500v5h-3.500v3h-5v-3H19v-5h3.500z" fill="#fff" transform="translate(0 -1)"/>
    <rect x="13" y="31" width="24" height="3.500" rx="1.750" [attr.fill]="color()[1]"/>
    <rect x="13" y="37.500" width="16" height="3" rx="1.500" fill="#b9d3e2"/>
    @switch (kind()) {
      @case ('bottle') {
        <rect x="43" y="28" width="10" height="7" rx="2" fill="#04045e"/>
        <rect x="38" y="34" width="20" height="24" rx="5" [attr.fill]="color()[0]" stroke="#fff" stroke-width="2"/>
        <rect x="42" y="42" width="12" height="9" rx="2" fill="#fff"/>
      }
      @case ('capsule') {
        <g transform="rotate(-40 45 47)" stroke="#fff" stroke-width="2">
          <rect x="31" y="40" width="28" height="13" rx="6.500" fill="#ffd166"/>
          <path d="M45 40h7.500a6.500 6.500 0 0 1 0 13H45z" fill="#ef525b"/>
        </g>
      }
      @default {
        <g stroke="#fff" stroke-width="2">
          <circle cx="47" cy="47" r="11" [attr.fill]="color()[0]"/>
          <circle cx="36" cy="53" r="7" fill="#ffd166"/>
        </g>
        <path d="M42 52l10-10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
      }
    }
  </svg> }`,
  styles: `:host { display: block; } svg { width: 100%; height: 100%; overflow: visible; }`,
})
export class Pack {
  m = input.required<Medicine>();

  kind = computed(() => {
    const f = this.m().form.toLowerCase();
    if (/sirop|solution|flacon|suspension|spray|goutte|inhal|buvable|inject|collyre/.test(f)) return 'bottle';
    return /g[ée]lule|capsule/.test(f) ? 'capsule' : 'blister';
  });

  /** Même catégorie (ou même principe actif) = même couleur. */
  color = computed(() => {
    const palette = [['#0077b6', '#045a8d'], ['#ef525b', '#c92f3c'], ['#00a6a6', '#007777'], ['#7b5cd6', '#5a3fb0'], ['#f08a24', '#c46a0f'], ['#2e9e5b', '#1f7542']];
    const key = this.m().category || this.m().activeIngredient;
    return palette[[...key].reduce((n, c) => n + c.charCodeAt(0), 0) % palette.length];
  });
}
