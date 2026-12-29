import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Avis } from '../partage/avis';
import { FournisseurCourant } from './fournisseur-courant';
import { Fournisseur } from './fournisseur.service';

/** Compte bloqué : en attente de la décision de l'administrateur, ou refusé. */
@Component({
  selector: 'app-attente-validation',
  imports: [Avis, RouterLink],
  template: `
    <h1>{{ fiche().nom }}</h1>
    @if (fiche().statut === 'REFUS') {
      <app-avis titre="Compte refusé ou désactivé" [texte]="fiche().motifRefus || 'Contactez un administrateur.'" />
    } @else {
      <app-avis titre="En attente de validation" texte="Votre profil a été envoyé. Vous serez averti ici dès que l’administrateur l’aura validé." />
    }
    <div class="rangee">
      <button class="btn" type="button" (click)="courant.fiche.relancer()">Actualiser</button>
      <a class="btn clair" routerLink="/">Retour au site</a>
    </div>
  `,
  styles: `
    :host { display: block; width: min(640px, 100%); }
    h1 { margin: 0 0 18px; font-size: clamp(30px, 4vw, 42px); overflow-wrap: anywhere; }
    app-avis { margin-bottom: 20px; }
  `,
})
export class AttenteValidation {
  readonly fiche = input.required<Fournisseur>();
  protected readonly courant = inject(FournisseurCourant);
}