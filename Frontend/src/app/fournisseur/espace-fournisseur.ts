import { Component, effect, inject, untracked } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AnnonceValidation } from './annonce-validation';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { AttenteValidation } from './attente-validation';
import { CreationFournisseur } from './creation-fournisseur';
import { FournisseurCourant } from './fournisseur-courant';

/**
 * Aiguillage du fournisseur connecté selon GET /me :
 * pas de profil -> création ; pas validé -> attente (bloqué) ; validé -> son espace.
 */
@Component({
  selector: 'app-espace-fournisseur',
  imports: [Attente, AttenteValidation, Avis, CreationFournisseur, RouterOutlet],
  providers: [FournisseurCourant],
  template: `
    @let fiche = courant.fiche.donnees();
    <div [class.cadre]="fiche?.statut !== 'VALIDE'" [class.centre]="fiche?.statut !== 'VALIDE'">
      @if (fiche?.statut === 'VALIDE') {
        <router-outlet />
      } @else if (fiche) {
        <app-attente-validation [fiche]="fiche" />
      } @else if (fiche === null) {
        <app-creation-fournisseur />
      } @else if (courant.fiche.erreur()) {
        <app-avis titre="Profil indisponible" [texte]="courant.fiche.erreur()">
          <button class="btn danger" type="button" (click)="courant.fiche.relancer()">Réessayer</button>
        </app-avis>
      } @else {
        <app-attente titre="Ouverture de votre espace" />
      }
    </div>
  `,
  styles: `
    .centre { display: flex; flex-direction: column; align-items: center; padding-block: 28px 48px; }
  `,
})
export class EspaceFournisseur {
  protected readonly courant = inject(FournisseurCourant);
  private readonly annonce = inject(AnnonceValidation);

  constructor() {
    effect(() => {
      const fiche = this.courant.fiche.donnees();
      if (fiche) untracked(() => this.annonce.examiner(fiche));
    });
  }
}