import { Component, inject, signal } from '@angular/core';
import { messageErreur } from '../services/chargement';
import { FormulaireFournisseur } from './formulaire-fournisseur';
import { FournisseurCourant } from './fournisseur-courant';
import { FournisseurSaisie, FournisseurService } from './fournisseur.service';

/** Première connexion : le fournisseur n'a pas encore de profil. */
@Component({
  selector: 'app-creation-fournisseur',
  imports: [FormulaireFournisseur],
  template: `
    <h1>Créez votre profil fournisseur</h1>
    <p>Un administrateur le vérifiera avant d’ouvrir votre espace.</p>
    <app-formulaire-fournisseur action="Envoyer à l’administrateur" [envoi]="envoi()" [erreur]="erreur()" (soumis)="creer($event)" />
  `,
  styles: `
    :host { display: block; width: min(820px, 100%); }
    h1 { margin: 0; font-size: clamp(30px, 4vw, 42px); }
    p { margin: 8px 0 24px; color: var(--gris); }
  `,
})
export class CreationFournisseur {
  private readonly service = inject(FournisseurService);
  private readonly courant = inject(FournisseurCourant);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected creer(saisie: FournisseurSaisie): void {
    this.envoi.set(true);
    this.erreur.set('');
    this.service.creer(saisie).subscribe({
      // la relecture affiche l'écran d'attente
      next: () => this.courant.fiche.relancer(),
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}