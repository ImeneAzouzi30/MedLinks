import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Fournisseur, FournisseurService, StatutValidation, TypeFournisseur } from '../fournisseur/fournisseur.service';
import { Attente } from '../partage/attente';
import { Avis } from '../partage/avis';
import { EntetePage } from '../partage/entete-page';
import { Fenetre } from '../partage/fenetre';
import { charger, messageErreur } from '../services/chargement';

@Component({
  selector: 'app-fournisseurs-administrateur',
  imports: [Attente, Avis, EntetePage, Fenetre, FormsModule],
  template: `
    <app-entete-page titre="Fournisseurs" sousTitre="Validez les demandes et gérez l’accès des fournisseurs" />
    @if (message()) {<p role="status">{{ message() }}</p>}
    @if (erreurAction() && !aDesactiver()) {<p class="erreur-champ" role="alert">{{ erreurAction() }}</p>}

    @if (fournisseurs.donnees(); as liste) {
      <div class="formulaire filtres">
        <label class="champ">Rechercher
          <input type="search" name="recherche" placeholder="Nom, téléphone ou gouvernorat" [ngModel]="recherche()" (ngModelChange)="recherche.set($event)" />
        </label>
        <label class="champ">Statut
          <select name="statut" [ngModel]="statut()" (ngModelChange)="statut.set($event)">
            <option value="">Tous les statuts</option>
            <option value="EN_ATTENTE">En attente</option>
            <option value="VALIDE">Validés</option>
            <option value="REFUS">Désactivés / refusés</option>
          </select>
        </label>
        <label class="champ">Type
          <select name="type" [ngModel]="type()" (ngModelChange)="type.set($event)">
            <option value="">Tous les types</option>
            <option value="LABORATOIRE">Laboratoire</option>
            <option value="SOLIDAIRE">Solidaire</option>
          </select>
        </label>
        <span class="gris" role="status">{{ visibles().length }} sur {{ liste.length }} fournisseur(s)</span>
      </div>
      <div class="defile">
        <table class="tableau">
          <thead><tr><th scope="col">Fournisseur</th><th scope="col">Type</th><th scope="col">Téléphone</th><th scope="col">Gouvernorat</th><th scope="col">Statut</th><th scope="col">Actions</th></tr></thead>
          <tbody>
            @for (f of visibles(); track f.nom) {
              <tr>
                <th scope="row">{{ f.nom }}@if (f.motifRefus) {<span>{{ f.motifRefus }}</span>}</th>
                <td data-titre="Type">{{ f.type === 'LABORATOIRE' ? 'Laboratoire' : 'Solidaire' }}</td>
                <td data-titre="Téléphone">{{ f.telephone }}</td>
                <td data-titre="Gouvernorat">{{ f.gouvernorat }}</td>
                <td data-titre="Statut">{{ libelleStatut(f.statut) }}</td>
                <td data-titre="Actions">
                  @if (f.statut !== 'VALIDE') {
                    <button class="btn clair" type="button" [disabled]="envoi()" (click)="decider(f, true)">
                      {{ f.statut === 'REFUS' ? 'Réactiver' : 'Valider' }}
                    </button>
                  } @else {
                    <button class="btn danger-clair" type="button" [disabled]="envoi()" (click)="aDesactiver.set(f)">Désactiver</button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="vide">{{ liste.length ? 'Aucun fournisseur ne correspond.' : 'Aucun fournisseur enregistré.' }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (fournisseurs.erreur()) {
      <app-avis titre="Fournisseurs indisponibles" [texte]="fournisseurs.erreur()">
        <button class="btn danger" type="button" (click)="fournisseurs.relancer()">Réessayer</button>
      </app-avis>
    } @else {
      <app-attente titre="Chargement des fournisseurs" />
    }

    @if (aDesactiver(); as f) {
      <app-fenetre [titre]="'Désactiver ' + f.nom + ' ?'" (ferme)="aDesactiver.set(null)">
        <p>Ses offres ne seront plus accessibles tant que vous ne l’aurez pas réactivé.</p>
        @if (erreurAction()) {<p class="erreur-champ" role="alert">{{ erreurAction() }}</p>}
        <div class="actions-fenetre">
          <button class="btn clair" type="button" (click)="aDesactiver.set(null)" [disabled]="envoi()">Annuler</button>
          <button class="btn danger" type="button" (click)="decider(f, false)" [disabled]="envoi()">Confirmer la désactivation</button>
        </div>
      </app-fenetre>
    }
  `,
  styles: `.filtres { margin-bottom: 16px; }`,
})
export class FournisseursAdministrateur {
  private readonly service = inject(FournisseurService);
  protected readonly fournisseurs = charger(() => this.service.listerPourAdministrateur());
  protected readonly recherche = signal('');
  protected readonly statut = signal<StatutValidation | ''>('');
  protected readonly type = signal<TypeFournisseur | ''>('');
  protected readonly aDesactiver = signal<Fournisseur | null>(null);
  protected readonly envoi = signal(false);
  protected readonly erreurAction = signal('');
  protected readonly message = signal('');

  protected readonly visibles = computed(() => {
    const terme = this.recherche().trim().toLocaleLowerCase('fr');
    const statut = this.statut();
    const type = this.type();
    return (this.fournisseurs.donnees() ?? []).filter((f) =>
      (!statut || f.statut === statut)
      && (!type || f.type === type)
      && (!terme || `${f.nom} ${f.telephone} ${f.gouvernorat}`.toLocaleLowerCase('fr').includes(terme)),
    );
  });

  protected libelleStatut(statut: StatutValidation): string {
    return statut === 'EN_ATTENTE' ? 'En attente' : statut === 'VALIDE' ? 'Validé' : 'Désactivé / refusé';
  }

  protected decider(f: Fournisseur, valider: boolean): void {
    this.envoi.set(true);
    this.erreurAction.set('');
    this.message.set('');
    (valider ? this.service.valider(f.nom) : this.service.desactiver(f.nom)).subscribe({
      next: () => {
        this.envoi.set(false);
        this.aDesactiver.set(null);
        this.message.set(valider ? `${f.nom} est validé.` : `${f.nom} est désactivé.`);
        this.fournisseurs.relancer();
      },
      error: (e: unknown) => {
        this.envoi.set(false);
        this.erreurAction.set(messageErreur(e));
      },
    });
  }
}
