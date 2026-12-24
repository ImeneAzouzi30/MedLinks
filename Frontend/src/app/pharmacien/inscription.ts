import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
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
      <app-formulaire-pharmacie [envoi]="envoi()" [erreur]="erreur()" (soumis)="inscrire($event)" />
    } @else {
      <app-sans-pharmacie />
    }
  `,
})
export class Inscription {
  private readonly service = inject(PharmacieService);
  protected readonly courante = inject(PharmacieCourante);
  private readonly router = inject(Router);
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected inscrire(p: PharmacieRequest): void {
    this.envoi.set(true);
    this.erreur.set('');
    this.service.creer(p).subscribe({
      next: (creee) => {
        this.courante.choisir(creee.id);
        this.courante.liste.relancer();
        this.router.navigate(['/pharmacien/fiche']);
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
