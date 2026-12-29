/*
 * From Uiverse.io by GreyD097 - https://uiverse.io/GreyD097/spicy-ape-9
 * MIT License, Copyright (c) GreyD097
 */
import { Component, input, output } from '@angular/core';
import { StatutOffre } from './offre.service';

/** Trois pastilles en éventail : modifier (gauche), retirer ou réactiver (milieu), supprimer (droite). */
@Component({
  selector: 'app-actions-offre',
  template: `
    <div class="boite">
      @if (statut() === 'ACTIVE' || statut() === 'EPUISEE') {
        <button class="zone gauche" type="button" title="Modifier" aria-label="Modifier" (click)="modifier.emit()"></button>
      } @else {
        <span class="zone gauche vide"></span>
      }
      @if (statut() === 'ACTIVE' || statut() === 'RETIREE') {
        <button class="zone milieu" type="button" [title]="statut() === 'ACTIVE' ? 'Retirer' : 'Réactiver'" [attr.aria-label]="statut() === 'ACTIVE' ? 'Retirer' : 'Réactiver'" (click)="basculer.emit()"></button>
      } @else {
        <span class="zone milieu vide"></span>
      }
      @if (statut() !== 'EPUISEE') {
        <button class="zone droite" type="button" title="Supprimer" aria-label="Supprimer" (click)="supprimer.emit()"></button>
      } @else {
        <span class="zone droite vide"></span>
      }

      <!-- les pastilles suivent les zones : le sélecteur CSS « ~ » les relie -->
      @if (statut() === 'ACTIVE' || statut() === 'EPUISEE') {
        <div class="pastille p-gauche" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.500l4 4" /></svg>
        </div>
      }
      @if (statut() !== 'EPUISEE') {
        <div class="pastille p-droite" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></svg>
        </div>
      }
      @if (statut() === 'ACTIVE' || statut() === 'RETIREE') {
        <div class="pastille p-milieu" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.500-4.500M5 3v4h4M4 13a8 8 0 0 0 14.500 4.500M19 21v-4h-4" /></svg>
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; flex: 1 1 100%; min-width: 0; }
    .boite { --taille: 3.2rem; position: relative; isolation: isolate; width: 100%; max-width: 12rem; height: 5rem; margin-inline: auto; display: flex; }

    .pastille { position: absolute; left: 50%; top: 50%; width: var(--taille); height: var(--taille); box-sizing: border-box; display: flex; justify-content: center; align-items: center; border: 3px solid #04045e; border-radius: 5px; opacity: 0.85; box-shadow: inset 0 0 4px rgb(0 0 0 / 0.4); transition: 0.3s; }
    svg { width: 24px; height: 24px; opacity: 0.7; transition: 0.25s; fill: none; stroke: #fff; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }

    .p-gauche { z-index: 30; background: #0077b6; transform: translate(-50%, -50%) rotate(90deg); }
    .p-droite { z-index: 40; background: #ef525b; transform: translate(-50%, -50%) rotate(-115deg); }
    .p-milieu { z-index: 50; background: #00b4d8; transform: translate(-50%, -50%) rotate(-45deg); }
    .p-milieu svg { animation: tourne 2.2s linear infinite; }

    .zone { position: relative; z-index: 60; flex: 1; height: 100%; padding: 0; border: 0; border-radius: 8px; background: none; cursor: pointer; }
    .vide { cursor: default; }

    /* survol (ou clavier) de la boîte : l'éventail s'ouvre */
    .boite:hover .p-gauche, .boite:focus-within .p-gauche { transform: translate(-170%, -50%) rotate(0deg); }
    .boite:hover .p-droite, .boite:focus-within .p-droite { transform: translate(70%, -50%) rotate(0deg); }
    .boite:hover .p-milieu, .boite:focus-within .p-milieu { transform: translate(-50%, -50%) rotate(0deg); }
    .boite:hover .p-milieu svg { animation: tourne 4s linear infinite; }

    /* survol d'une zone : sa pastille ressort, puis s'enfonce au clic */
    button.gauche:hover ~ .p-gauche, button.gauche:focus-visible ~ .p-gauche { opacity: 1; transform: translate(-170%, -50%) scale(1.05); }
    button.droite:hover ~ .p-droite, button.droite:focus-visible ~ .p-droite { opacity: 1; transform: translate(70%, -50%) scale(1.05); }
    button.milieu:hover ~ .p-milieu, button.milieu:focus-visible ~ .p-milieu { opacity: 1; transform: translate(-50%, -50%) scale(1.05); }
    button.gauche:hover ~ .p-gauche svg, button.droite:hover ~ .p-droite svg, button.milieu:hover ~ .p-milieu svg { width: 25px; opacity: 0.9; }
    button.gauche:active ~ .p-gauche { transform: translate(-170%, -50%) scale(0.9); }
    button.droite:active ~ .p-droite { transform: translate(70%, -50%) scale(0.9); }
    button.milieu:active ~ .p-milieu { transform: translate(-50%, -50%) scale(0.9); }

    /* écran tactile : pas de survol, l'éventail reste ouvert */
    @media (hover: none) {
      .p-gauche { transform: translate(-170%, -50%); }
      .p-droite { transform: translate(70%, -50%); }
      .p-milieu { transform: translate(-50%, -50%); }
    }
    @media (max-width: 600px) { .boite { --taille: 2.4rem; } }
    @media (prefers-reduced-motion: reduce) { .p-milieu svg, .boite:hover .p-milieu svg { animation: none; } }

    @keyframes tourne { to { transform: rotate(360deg); } }
  `,
})
export class ActionsOffre {
  readonly statut = input.required<StatutOffre>();
  readonly modifier = output<void>();
  readonly basculer = output<void>();
  readonly supprimer = output<void>();
}