import { Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PharmacieRequest } from '../modeles';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { EntetePage } from '../partage/entete-page';
import { FormulairePharmacie } from '../partage/formulaire-pharmacie';
import { charger, messageErreur } from '../services/chargement';
import { CompteService } from '../services/compte.service';
import { PharmacieService } from '../services/pharmacie.service';

/** Création (sans id) ou modification d'une pharmacie. */
@Component({
  selector: 'app-edition-pharmacie',
  imports: [Attente, Avis, EntetePage, FormulairePharmacie, RouterLink],
  template: `
    <app-entete-page [titre]="id() ? 'Modifier la pharmacie' : 'Créer une pharmacie'" [sousTitre]="id() ? 'Changer l’identité, l’adresse ou le type relance la vérification' : 'Choisissez son pharmacien, puis ajoutez les pièces à l’étape suivante'">
      <a class="lien" [routerLink]="id() ? ['/administrateur/pharmacies', id()] : '/administrateur/pharmacies'">{{ id() ? 'Retour au dossier' : 'Retour à la liste' }}</a>
    </app-entete-page>
    @if (comptes.erreur()) {
      <app-avis titre="Liste des pharmaciens indisponible" [texte]="comptes.erreur()">
        <button class="btn danger" type="button" (click)="comptes.relancer()">Réessayer</button>
      </app-avis>
    }
    @if (!id() || dossier.donnees()) {
      <app-formulaire-pharmacie [dossier]="dossier.donnees()" [comptes]="comptes.donnees()" [envoi]="envoi()" [erreur]="erreur()" (compteCree)="comptes.relancer()" (soumis)="enregistrer($event)" />
    } @else if (dossier.erreur()) {
      <app-avis titre="Pharmacie indisponible" [texte]="dossier.erreur()">
        <button class="btn danger" type="button" (click)="dossier.relancer()">Réessayer</button>
      </app-avis>
    } @else {
      <app-attente titre="Ouverture de la fiche" />
    }
  `,
})
export class EditionPharmacie {
  readonly id = input<string>();
  private readonly service = inject(PharmacieService);
  private readonly router = inject(Router);
  private readonly listeComptes = inject(CompteService).pharmaciens();
  protected readonly comptes = charger(() => (this.id() ? undefined : this.listeComptes));
  protected readonly dossier = charger(() => (this.id() ? this.service.dossier(Number(this.id())) : undefined));
  protected readonly envoi = signal(false);
  protected readonly erreur = signal('');

  protected enregistrer(p: PharmacieRequest): void {
    const id = this.id();
    this.envoi.set(true);
    this.erreur.set('');
    (id ? this.service.modifier(Number(id), p) : this.service.creer(p)).subscribe({
      next: (r) => this.router.navigate(['/administrateur/pharmacies', r.id]),
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreur.set(messageErreur(e));
      },
    });
  }
}
