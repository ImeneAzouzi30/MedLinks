import { Component, computed, input } from '@angular/core';
import { simplifier } from '../services/medicament.service';

const DESSINS: Record<string, string> = {
  antibiotique: 'bouclier', antiseptique: 'bouclier', cardiologie: 'coeur', diabete: 'goutte', 'anti-inflammatoire': 'flamme',
  thyroide: 'papillon', antalgique: 'eclair', digestif: 'verre', cholesterol: 'artere', allergie: 'fleur', vitamines: 'agrume', respiratoire: 'souffle',
};

/** Dessin d'une catégorie ; il s'anime quand la souris passe sur le lien qui le contient. */
@Component({
  selector: 'app-dessin-categorie',
  template: `
    <svg viewBox="0 0 64 64" aria-hidden="true">
      @switch (dessin()) {
        @case ('bouclier') {
          <g class="pulse"><path fill="#0077b6" d="M32 7 53 14v17c0 13-9 22-21 27C20 53 11 44 11 31V14z" /><path fill="#00b4d8" d="M32 7v51C20 53 11 44 11 31V14z" /></g>
          <path class="tourne" fill="#fff" d="M28 21h8v7h7v8h-7v7h-8v-7h-7v-8h7z" />
        }
        @case ('coeur') {
          <g class="bat"><path fill="#ef5b5b" d="M32 55C12 41 7 31 7 23 7 15 13 10 20 10c5 0 9 3 12 7 3-4 7-7 12-7 7 0 13 5 13 13 0 8-5 18-25 32z" /><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" d="M15 24c0-4 2-6 5-6" /></g>
        }
        @case ('goutte') {
          <g class="tombe"><path fill="#ef5b5b" d="M32 6c10 13 17 22 17 32a17 17 0 0 1-34 0C15 28 22 19 32 6z" /><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" d="M23 39c0 5 3 8 7 9" /></g>
        }
        @case ('flamme') {
          <g class="vacille"><path fill="#ef5b5b" d="M34 5c3 11 17 17 17 33a19 19 0 0 1-38 0c0-8 4-13 8-17 1 4 3 6 5 7 0-9 3-17 8-23z" /><path fill="#ffc46b" d="M33 29c1 6 8 9 8 17a9 9 0 0 1-18 0c0-7 7-10 10-17z" /></g>
        }
        @case ('papillon') {
          <g class="aile gauche"><path fill="#0077b6" d="M31 31C27 15 8 9 7 19c-1 9 8 14 24 14z" /><path fill="#00b4d8" d="M31 32C17 33 10 41 14 49c4 7 15 1 17-14z" /></g>
          <g class="aile droite"><path fill="#0077b6" d="M33 31c4-16 23-22 24-12 1 9-8 14-24 14z" /><path fill="#00b4d8" d="M33 32c14 1 21 9 17 17-4 7-15 1-17-14z" /></g>
          <path fill="none" stroke="#03045e" stroke-width="4" stroke-linecap="round" d="M32 23v24M32 23l-5-9M32 23l5-9" />
        }
        @case ('eclair') {
          <path class="secoue" fill="#ffb84d" d="M37 4 13 36h16l-4 24 26-34H34z" />
        }
        @case ('verre') {
          <path fill="#fff" d="M13 10h38l-5 46H18z" /><path fill="#00b4d8" d="M15 24h34l-3.500 32H18.500z" />
          <g fill="#fff"><circle class="bulle" cx="25" cy="48" r="3.500" /><circle class="bulle b2" cx="34" cy="51" r="2.500" /><circle class="bulle b3" cx="39" cy="45" r="4" /></g>
        }
        @case ('artere') {
          <rect x="4" y="17" width="56" height="30" rx="15" fill="#ef5b5b" /><rect x="4" y="23" width="56" height="18" rx="9" fill="#a92c3a" />
          <g class="coule" fill="#ffc46b"><circle cx="17" cy="32" r="6" /><circle cx="32" cy="32" r="4" /><circle cx="45" cy="32" r="6" /></g>
        }
        @case ('fleur') {
          <g class="tourne" fill="#ff9db0"><circle cx="32" cy="16" r="10" /><circle cx="47" cy="27" r="10" /><circle cx="41" cy="45" r="10" /><circle cx="23" cy="45" r="10" /><circle cx="17" cy="27" r="10" /></g><circle cx="32" cy="32" r="8" fill="#ffc46b" />
        }
        @case ('agrume') {
          <g class="tourne"><circle cx="32" cy="32" r="25" fill="#ff9f40" /><circle cx="32" cy="32" r="20" fill="#ffd591" /><path fill="none" stroke="#ff9f40" stroke-width="4" d="M32 12v40M14.700 22l34.600 20M14.700 42l34.600-20" /></g>
        }
        @case ('souffle') {
          <g fill="none" stroke="#0077b6" stroke-width="5" stroke-linecap="round"><path class="file" d="M7 25h32c9 0 9-13 0-13-4 0-6 2-6 5" /><path class="file f2" stroke="#00b4d8" d="M12 35h38" /><path class="file f3" d="M7 45h27c8 0 8 11 0 11-3 0-5-2-5-4" /></g>
        }
        @default {
          <g class="tourne"><rect x="9" y="22" width="46" height="20" rx="10" fill="#00b4d8" transform="rotate(-35 32 32)" /><path fill="#0077b6" d="M32 22h13a10 10 0 0 1 0 20H32z" transform="rotate(-35 32 32)" /></g>
        }
      }
    </svg>
  `,
  styles: `
    :host { display: inline-flex; }
    svg { width: 100%; height: 100%; overflow: visible; }
    svg * { transform-box: fill-box; transform-origin: center; }
    .vacille { transform-origin: bottom; }
    .gauche { transform-origin: right; }
    .droite { transform-origin: left; }
    :host-context(a:is(:hover, :focus-visible, .choisi)) {
      .pulse { animation: pulse 0.9s ease-in-out infinite; }
      .tourne { animation: tourne 1.1s var(--rebond) both; }
      .bat { animation: bat 0.9s ease-in-out infinite; }
      .tombe { animation: tombe 1.1s ease-in infinite; }
      .vacille { animation: vacille 0.7s ease-in-out infinite alternate; }
      .aile { animation: aile 0.45s ease-in-out infinite alternate; }
      .secoue { animation: secoue 0.6s linear infinite; }
      .bulle { animation: bulle 1.2s ease-in infinite; }
      .b2 { animation-delay: -0.4s; }
      .b3 { animation-delay: -0.8s; }
      .coule { animation: coule 0.8s ease-in-out infinite alternate; }
      .file { animation: file 0.7s ease-in-out infinite alternate; }
      .f2 { animation-delay: -0.35s; }
      .f3 { animation-delay: -0.55s; }
    }
    @keyframes pulse { 50% { transform: scale(1.08); } }
    @keyframes tourne { from { transform: rotate(-180deg); } }
    @keyframes bat { 0%, 45%, 100% { transform: none; } 15% { transform: scale(1.18); } 30% { transform: scale(0.96); } 38% { transform: scale(1.1); } }
    @keyframes tombe { 0% { transform: translateY(-26px) scale(0.5); opacity: 0; } 45% { transform: none; opacity: 1; } 55% { transform: scale(1.14, 0.88); } 68%, 90% { transform: none; opacity: 1; } 100% { opacity: 0; } }
    @keyframes vacille { from { transform: skewX(-7deg) scaleY(0.94); } to { transform: skewX(6deg) scaleY(1.08); } }
    @keyframes aile { to { transform: scaleX(0.35); } }
    @keyframes secoue { 25% { transform: translate(-2px, 1px) rotate(-6deg); } 75% { transform: translate(2px, -1px) rotate(6deg); } }
    @keyframes bulle { 0% { transform: none; opacity: 1; } 100% { transform: translateY(-24px) scale(1.3); opacity: 0; } }
    @keyframes coule { from { transform: translateX(-4px); } to { transform: translateX(5px); } }
    @keyframes file { from { transform: translateX(-4px); } to { transform: translateX(5px); } }
  `,
})
export class DessinCategorie {
  readonly categorie = input.required<string>();
  protected readonly dessin = computed(() => DESSINS[simplifier(this.categorie())]);
}
