import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { PharmacieRequest } from '../modeles';
import { EntetePage } from '../partage/entete-page';
import { messageErreur } from '../services/chargement';
import { PharmacieService } from '../services/pharmacie.service';
import { FormulairePharmacie } from '../partage/formulaire-pharmacie';
import { PharmacieCourante } from './pharmacie-courante';
import { SansPharmacie } from './sans-pharmacie';

@Component({
  selector: 'app-inscription',
  imports: [EntetePage, FormulairePharmacie, RouterLink, SansPharmacie],
  template: `
    <app-entete-page titre="Créer ma pharmacie" sousTitre="Un administrateur vérifie votre dossier avant qu’elle soit visible" />
    @if (courante.pharmacie(); as p) {
      <p>Vous gérez déjà {{ p.nom }}. Un pharmacien ne peut avoir qu’une seule pharmacie.</p>
      <a class="btn" routerLink="/pharmacien/fiche">Voir ma pharmacie</a>
    } @else if (courante.liste.donnees()) {
      <app-formulaire-pharmacie [compte]="auth.profil()?.id" [envoi]="envoi()" [erreur]="erreur()" (soumis)="inscrire($event)" />
    } @else {
      <app-sans-pharmacie />
    }
  `,
})
export class Inscription {
  private readonly service = inject(PharmacieService);
  protected readonly courante = inject(PharmacieCourante);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly creee = signal(false);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  constructor() {
    // la fiche s'ouvre quand la nouvelle pharmacie est dans la liste
    effect(() => {
      if (this.creee() && this.courante.pharmacie()) this.router.navigateByUrl('/pharmacien/fiche');
    });
  }

  protected inscrire(p: PharmacieRequest): void {
    this.envoi.set(true);
    this.erreur.set('');
    this.service.creer(p).subscribe({
      next: () => {
        this.creee.set(true);
        this.courante.liste.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
