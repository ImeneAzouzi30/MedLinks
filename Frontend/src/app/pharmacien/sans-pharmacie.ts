import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { PharmacieCourante } from './pharmacie-courante';

/** Affiché tant qu'aucune pharmacie n'est chargée : attente, panne ou inscription à faire. */
@Component({
  selector: 'app-sans-pharmacie',
  imports: [Attente, Avis, RouterLink],
  template: `
    @if (liste.erreur()) {
      <app-avis titre="Pharmacie indisponible" [texte]="liste.erreur()">
        <button class="btn danger" type="button" (click)="liste.relancer()">Réessayer</button>
      </app-avis>
    } @else if (liste.enCours()) {
      <app-attente titre="Ouverture de votre espace" />
    } @else {
      <h1>Créez votre pharmacie</h1>
      <p>Un pharmacien gère une seule pharmacie. Elle sera visible par les clients après validation par un administrateur.</p>
      <a class="btn" routerLink="/pharmacien/inscription">Créer ma pharmacie</a>
    }
  `,
})
export class SansPharmacie {
  protected readonly liste = inject(PharmacieCourante).liste;
}
